# Step Functions State Machines Module

variable "state_machine_name" {
  description = "Name of the state machine"
  type        = string
}

variable "definition" {
  description = "State machine definition in JSON format"
  type        = string
}

variable "tags" {
  description = "Tags to apply to resources"
  type        = map(string)
  default     = {}
}

# IAM role for State Machine
resource "aws_iam_role" "state_machine" {
  name = "${var.state_machine_name}-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "states.amazonaws.com"
        }
      }
    ]
  })

  tags = var.tags
}

# Policy for State Machine
resource "aws_iam_role_policy" "state_machine" {
  name = "${var.state_machine_name}-policy"
  role = aws_iam_role.state_machine.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "lambda:InvokeFunction"
        ]
        Resource = "*"
      },
      {
        Effect = "Allow"
        Action = [
          "logs:CreateLogDelivery",
          "logs:GetLogDelivery",
          "logs:UpdateLogDelivery",
          "logs:DeleteLogDelivery",
          "logs:ListLogDeliveries",
          "logs:PutResourcePolicy",
          "logs:DescribeResourcePolicies",
          "logs:DescribeLogGroups"
        ]
        Resource = "*"
      }
    ]
  })
}

# CloudWatch Log Group for State Machine
resource "aws_cloudwatch_log_group" "state_machine" {
  name              = "/aws/states/${var.state_machine_name}"
  retention_in_days = 30

  tags = var.tags
}

# State Machine
resource "aws_sfn_state_machine" "state_machine" {
  name     = var.state_machine_name
  role_arn = aws_iam_role.state_machine.arn

  definition = var.definition

  logging_configuration {
    log_destination        = "${aws_cloudwatch_log_group.state_machine.arn}:*"
    include_execution_data = true
    level                  = "ALL"
  }

  tracing_configuration {
    enabled = true
  }

  tags = var.tags
}

# Outputs
output "state_machine_arn" {
  value = aws_sfn_state_machine.state_machine.arn
}

output "state_machine_name" {
  value = aws_sfn_state_machine.state_machine.name
}

output "state_machine_role_arn" {
  value = aws_iam_role.state_machine.arn
}
