# DynamoDB Tables Module

variable "requests_table_name" {
  description = "Name of the requests DynamoDB table"
  type        = string
}

variable "eligibility_table_name" {
  description = "Name of the eligibility DynamoDB table"
  type        = string
}

variable "approvals_table_name" {
  description = "Name of the approvals DynamoDB table"
  type        = string
}

variable "settings_table_name" {
  description = "Name of the settings DynamoDB table"
  type        = string
}

variable "requests_table_gsi" {
  description = "Global secondary indexes for requests table"
  type = list(object({
    name            = string
    hash_key        = string
    range_key       = string
    projection_type = string
  }))
  default = []
}

variable "tags" {
  description = "Tags to apply to resources"
  type        = map(string)
  default     = {}
}

# Requests Table
resource "aws_dynamodb_table" "requests" {
  name           = var.requests_table_name
  billing_mode   = "PAY_PER_REQUEST"
  hash_key       = "id"
  stream_enabled = true
  stream_view_type = "NEW_AND_OLD_IMAGES"

  attribute {
    name = "id"
    type = "S"
  }

  attribute {
    name = "userId"
    type = "S"
  }

  attribute {
    name = "status"
    type = "S"
  }

  attribute {
    name = "createdAt"
    type = "S"
  }

  attribute {
    name = "requestedStartTime"
    type = "S"
  }

  dynamic "global_secondary_index" {
    for_each = var.requests_table_gsi
    content {
      name            = global_secondary_index.value.name
      hash_key        = global_secondary_index.value.hash_key
      range_key       = global_secondary_index.value.range_key
      projection_type = global_secondary_index.value.projection_type
    }
  }

  point_in_time_recovery {
    enabled = true
  }

  server_side_encryption {
    enabled = true
  }

  ttl {
    attribute_name = "ttl"
    enabled        = true
  }

  tags = var.tags
}

# Eligibility Table
resource "aws_dynamodb_table" "eligibility" {
  name         = var.eligibility_table_name
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "id"

  attribute {
    name = "id"
    type = "S"
  }

  point_in_time_recovery {
    enabled = true
  }

  server_side_encryption {
    enabled = true
  }

  tags = var.tags
}

# Approvals Table
resource "aws_dynamodb_table" "approvals" {
  name         = var.approvals_table_name
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "id"

  attribute {
    name = "id"
    type = "S"
  }

  point_in_time_recovery {
    enabled = true
  }

  server_side_encryption {
    enabled = true
  }

  tags = var.tags
}

# Settings Table
resource "aws_dynamodb_table" "settings" {
  name         = var.settings_table_name
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "id"

  attribute {
    name = "id"
    type = "S"
  }

  server_side_encryption {
    enabled = true
  }

  tags = var.tags
}

# Outputs
output "requests_table_name" {
  value = aws_dynamodb_table.requests.name
}

output "requests_table_arn" {
  value = aws_dynamodb_table.requests.arn
}

output "requests_table_stream_arn" {
  value = aws_dynamodb_table.requests.stream_arn
}

output "eligibility_table_name" {
  value = aws_dynamodb_table.eligibility.name
}

output "eligibility_table_arn" {
  value = aws_dynamodb_table.eligibility.arn
}

output "approvals_table_name" {
  value = aws_dynamodb_table.approvals.name
}

output "approvals_table_arn" {
  value = aws_dynamodb_table.approvals.arn
}

output "settings_table_name" {
  value = aws_dynamodb_table.settings.name
}

output "settings_table_arn" {
  value = aws_dynamodb_table.settings.arn
}
