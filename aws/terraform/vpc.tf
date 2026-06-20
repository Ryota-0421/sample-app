################################################################################
# Availability Zones
################################################################################

data "aws_availability_zones" "available" {
  state = "available"
}

################################################################################
# VPC
################################################################################

resource "aws_vpc" "main" {
  cidr_block           = var.vpc_cidr
  enable_dns_hostnames = true
  enable_dns_support   = true

  tags = {
    Name = "${local.prefix}-vpc"
  }
}

################################################################################
# Internet Gateway
################################################################################

resource "aws_internet_gateway" "main" {
  vpc_id = aws_vpc.main.id

  tags = {
    Name = "${local.prefix}-igw"
  }
}

################################################################################
# Public Subnets (x2)
################################################################################

resource "aws_subnet" "public" {
  count = 2

  vpc_id                  = aws_vpc.main.id
  cidr_block              = cidrsubnet(var.vpc_cidr, 8, count.index) # .0, .1
  availability_zone       = data.aws_availability_zones.available.names[count.index]
  map_public_ip_on_launch = true

  tags = {
    Name = "${local.prefix}-public-${data.aws_availability_zones.available.names[count.index]}"
  }
}

################################################################################
# Private Isolated Subnets (x2)
################################################################################

resource "aws_subnet" "private_isolated" {
  count = 2

  vpc_id            = aws_vpc.main.id
  cidr_block        = cidrsubnet(var.vpc_cidr, 8, 100 + count.index) # .100, .101
  availability_zone = data.aws_availability_zones.available.names[count.index]

  tags = {
    Name = "${local.prefix}-private-isolated-${data.aws_availability_zones.available.names[count.index]}"
  }
}

################################################################################
# Public Route Table (with IGW route)
################################################################################

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id

  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.main.id
  }

  tags = {
    Name = "${local.prefix}-public-rt"
  }
}

resource "aws_route_table_association" "public" {
  count = 2

  subnet_id      = aws_subnet.public[count.index].id
  route_table_id = aws_route_table.public.id
}

################################################################################
# Private Isolated Route Table (no routes = fully isolated)
################################################################################

resource "aws_route_table" "private_isolated" {
  vpc_id = aws_vpc.main.id

  tags = {
    Name = "${local.prefix}-private-isolated-rt"
  }
}

resource "aws_route_table_association" "private_isolated" {
  count = 2

  subnet_id      = aws_subnet.private_isolated[count.index].id
  route_table_id = aws_route_table.private_isolated.id
}
