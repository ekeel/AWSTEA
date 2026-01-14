# Terragrunt configuration for AWSTEA infrastructure
# This file can be used to manage environment-specific configurations

locals {
  # Load environment-specific variables
  env_vars = read_terragrunt_config(find_in_parent_folders("env.hcl"))
  
  # Common tags
  common_tags = {
    Project     = "AWSTEA"
    Environment = local.env_vars.locals.environment
    ManagedBy   = "Terragrunt"
  }
}

# Configure Terragrunt to automatically store tfstate files in an S3 bucket
remote_state {
  backend = "s3"
  config = {
    encrypt        = true
    bucket         = "awstea-terraform-state-${local.env_vars.locals.aws_account_id}"
    key            = "${path_relative_to_include()}/terraform.tfstate"
    region         = local.env_vars.locals.aws_region
    dynamodb_table = "awstea-terraform-locks"
  }
  generate = {
    path      = "backend.tf"
    if_exists = "overwrite_terragrunt"
  }
}

# Generate an AWS provider block
generate "provider" {
  path      = "provider.tf"
  if_exists = "overwrite_terragrunt"
  contents  = <<EOF
provider "aws" {
  region = "${local.env_vars.locals.aws_region}"
  
  default_tags {
    tags = ${jsonencode(local.common_tags)}
  }
}

provider "aws" {
  alias  = "aft_hub"
  region = "${local.env_vars.locals.aft_hub_region}"
  
  assume_role {
    role_arn = "arn:aws:iam::${local.env_vars.locals.aft_hub_account_id}:role/AWSAFTExecution"
  }
}
EOF
}

# Configure root level variables that all resources can inherit
inputs = merge(
  local.env_vars.locals,
  {
    tags = local.common_tags
  }
)
