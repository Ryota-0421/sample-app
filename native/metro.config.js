const { getDefaultConfig } = require('expo/metro-config')
const path = require('node:path')

const config = getDefaultConfig(__dirname)

// 親ディレクトリのschemaフォルダを監視対象に追加
config.watchFolders = [
  ...(config.watchFolders || []),
  path.resolve(__dirname, '../schema'),
  path.resolve(__dirname, '../lib'),
  path.resolve(__dirname, '../server'),
  path.resolve(__dirname, '../util')
]

// エイリアスの解決設定
config.resolver = {
  ...config.resolver,
  nodeModulesPaths: [
    path.resolve(__dirname, 'node_modules'),
    path.resolve(__dirname, '../node_modules')
  ],
  extraNodeModules: {
    '~': path.resolve(__dirname, '..')
  }
}

module.exports = config
