/**
 * Bug Report Form (GAS Web App)
 *
 * フロー:
 *   1. ユーザーがHTMLフォームから送信
 *   2. スクリーンショットをGoogle Driveへ保存
 *   3. 報告内容をスプレッドシートへ追記
 *   4. Claude Code routine API を発火
 *
 * PropertiesService で管理する設定（スクリプトプロパティ）:
 *   - ANTHROPIC_TOKEN   : Claude API トークン（Bearer）
 *   - ROUTINE_ID        : trig_xxx... (例: trig_016ebx5ZsdBsBTBijsHH1Ph5)
 *   - SPREADSHEET_ID    : （任意）追記先スプレッドシートのID。
 *                         container-bound（`clasp create --type sheets` で作成）の場合は
 *                         バインド先のスプシを自動利用するため未設定でよい。
 *   - SHEET_NAME        : 追記先シート名（省略時は "bug-reports"）
 *   - DRIVE_FOLDER_ID   : 添付保存先フォルダID（省略時はマイドライブ直下）
 */

var ROUTINE_API_BASE = 'https://api.anthropic.com/v1/claude_code/routines/'
var ANTHROPIC_VERSION = '2023-06-01'
var ANTHROPIC_BETA = 'experimental-cc-routine-2026-04-01'
var DEFAULT_SHEET_NAME = 'bug-reports'

var SHEET_HEADERS = [
  '受付日時',
  '報告者名',
  'メール',
  '概要',
  '詳細',
  'ブラウザ/OS',
  '発生URL',
  '添付ファイル',
  'Routine発火結果'
]

function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('バグ報告フォーム')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
}

/**
 * フロントから google.script.run で呼ばれるエンドポイント
 * @param {Object} payload
 */
function submitBugReport(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('不正なリクエストです。')
  }

  var required = ['reporterName', 'reporterEmail', 'summary', 'details']
  for (var i = 0; i < required.length; i++) {
    if (!payload[required[i]]) {
      throw new Error(`必須項目が未入力です：${required[i]}`)
    }
  }

  var receivedAt = new Date()
  var attachmentInfo = null
  if (payload.attachment?.base64) {
    attachmentInfo = saveAttachmentToDrive_(payload.attachment, receivedAt)
  }

  var rowResult = appendToSpreadsheet_(payload, receivedAt, attachmentInfo)

  var routineResult = fireClaudeRoutine_(payload, receivedAt, attachmentInfo)

  if (rowResult?.rowNumber) {
    updateRoutineResultCell_(rowResult.rowNumber, routineResult.summary)
  }

  return {
    ok: true,
    receivedAt: receivedAt.toISOString(),
    routine: routineResult.summary
  }
}

/**
 * Drive に添付ファイルを保存する。
 * @param {{name:string, mimeType:string, base64:string}} attachment
 * @param {Date} receivedAt
 */
function saveAttachmentToDrive_(attachment, receivedAt) {
  var props = PropertiesService.getScriptProperties()
  var folderId = props.getProperty('DRIVE_FOLDER_ID')

  var bytes = Utilities.base64Decode(attachment.base64)
  var safeName = (attachment.name || 'screenshot').replace(/[\\/:*?"<>|]/g, '_')
  var filename =
    Utilities.formatDate(receivedAt, 'Asia/Tokyo', 'yyyyMMdd-HHmmss') +
    '_' +
    safeName
  var blob = Utilities.newBlob(
    bytes,
    attachment.mimeType || 'image/png',
    filename
  )

  var folder = folderId
    ? DriveApp.getFolderById(folderId)
    : DriveApp.getRootFolder()
  var file = folder.createFile(blob)
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW)
  } catch (_e) {
    // 共有ドライブ等で失敗する場合があるが致命ではない
  }

  return {
    name: filename,
    url: file.getUrl(),
    id: file.getId()
  }
}

/**
 * バインド先 or PropertiesService のIDからスプシを取得する。
 * container-bound (`clasp create --type sheets`) の場合は getActiveSpreadsheet が優先される。
 */
function getSpreadsheet_() {
  var active = SpreadsheetApp.getActiveSpreadsheet()
  if (active) return active
  var ssId =
    PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID')
  if (!ssId) {
    throw new Error(
      'スプレッドシートが未紐付けです。clasp create --type sheets でバインドするか、' +
        'SPREADSHEET_ID をスクリプトプロパティに設定してください。'
    )
  }
  return SpreadsheetApp.openById(ssId)
}

/**
 * シートを取得し、必要ならヘッダ行を初期化する。
 */
function ensureSheet_() {
  var sheetName =
    PropertiesService.getScriptProperties().getProperty('SHEET_NAME') ||
    DEFAULT_SHEET_NAME
  var ss = getSpreadsheet_()
  var sheet = ss.getSheetByName(sheetName)
  if (!sheet) {
    sheet = ss.insertSheet(sheetName)
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(SHEET_HEADERS)
    sheet.getRange(1, 1, 1, SHEET_HEADERS.length).setFontWeight('bold')
    sheet.setFrozenRows(1)
  }
  return sheet
}

/**
 * 初回セットアップ：GASエディタから一度だけ手動実行する用途。
 * バインド先スプシにヘッダ行を作り、スプシIDをログに出す。
 */
function setup() {
  var sheet = ensureSheet_()
  var ss = sheet.getParent()
  Logger.log('Spreadsheet ready:')
  Logger.log(` - name: ${ss.getName()}`)
  Logger.log(` - id  : ${ss.getId()}`)
  Logger.log(` - url : ${ss.getUrl()}`)
  Logger.log(` - sheet: ${sheet.getName()}`)
  return {
    id: ss.getId(),
    url: ss.getUrl(),
    sheet: sheet.getName()
  }
}

/**
 * スプレッドシートへ1行追記する。
 */
function appendToSpreadsheet_(payload, receivedAt, attachmentInfo) {
  var sheet = ensureSheet_()

  var attachmentCell = ''
  if (attachmentInfo) {
    attachmentCell = `=HYPERLINK("${attachmentInfo.url}","${attachmentInfo.name}")`
  }

  sheet.appendRow([
    Utilities.formatDate(receivedAt, 'Asia/Tokyo', 'yyyy/MM/dd HH:mm:ss'),
    payload.reporterName || '',
    payload.reporterEmail || '',
    payload.summary || '',
    payload.details || '',
    payload.browser || '',
    payload.url || '',
    attachmentCell,
    '送信中...'
  ])

  return { rowNumber: sheet.getLastRow() }
}

function updateRoutineResultCell_(rowNumber, resultText) {
  var sheet = ensureSheet_()
  var colIndex = SHEET_HEADERS.indexOf('Routine発火結果') + 1
  sheet.getRange(rowNumber, colIndex).setValue(resultText)
}

/**
 * Claude Code の routine を発火する。
 */
function fireClaudeRoutine_(payload, receivedAt, attachmentInfo) {
  var props = PropertiesService.getScriptProperties()
  var token = props.getProperty('ANTHROPIC_TOKEN')
  var routineId = props.getProperty('ROUTINE_ID')
  if (!token) {
    return { summary: 'スキップ: ANTHROPIC_TOKEN未設定' }
  }
  if (!routineId) {
    return { summary: 'スキップ: ROUTINE_ID未設定' }
  }

  var url = `${ROUTINE_API_BASE + routineId}/fire`
  var text = buildRoutineText_(payload, receivedAt, attachmentInfo)
  var options = {
    method: 'post',
    contentType: 'application/json',
    headers: {
      Authorization: `Bearer ${token}`,
      'anthropic-version': ANTHROPIC_VERSION,
      'anthropic-beta': ANTHROPIC_BETA
    },
    payload: JSON.stringify({ text: text }),
    muteHttpExceptions: true
  }

  var res = UrlFetchApp.fetch(url, options)
  var code = res.getResponseCode()
  var body = res.getContentText()
  var ok = code >= 200 && code < 300
  var trimmed = body.length > 200 ? `${body.substring(0, 200)}...` : body

  return {
    ok: ok,
    code: code,
    summary: ok ? `OK (${code})` : `NG (${code}): ${trimmed}`
  }
}

function buildRoutineText_(payload, receivedAt, attachmentInfo) {
  var lines = []
  lines.push(`【バグ報告】${payload.summary}`)
  lines.push(
    '受付: ' +
      Utilities.formatDate(receivedAt, 'Asia/Tokyo', 'yyyy/MM/dd HH:mm:ss')
  )
  lines.push(`報告者: ${payload.reporterName} <${payload.reporterEmail}>`)
  if (payload.browser) lines.push(`環境: ${payload.browser}`)
  if (payload.url) lines.push(`URL: ${payload.url}`)
  if (attachmentInfo) lines.push(`添付: ${attachmentInfo.url}`)
  lines.push('')
  lines.push('--- 詳細 ---')
  lines.push(payload.details)
  return lines.join('\n')
}
