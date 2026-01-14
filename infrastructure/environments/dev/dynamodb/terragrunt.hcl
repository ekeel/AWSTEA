# DynamoDB tables for AWSTEA

terraform {
  source = "../../modules/dynamodb"
}

include "root" {
  path = find_in_parent_folders()
}

inputs = {
  # Requests table
  requests_table_name = "awstea-requests"
  requests_table_gsi = [
    {
      name            = "userId-index"
      hash_key        = "userId"
      range_key       = "createdAt"
      projection_type = "ALL"
    },
    {
      name            = "status-index"
      hash_key        = "status"
      range_key       = "requestedStartTime"
      projection_type = "ALL"
    }
  ]
  
  # Eligibility table
  eligibility_table_name = "awstea-eligibility"
  
  # Approvals table
  approvals_table_name = "awstea-approvals"
  
  # Settings table
  settings_table_name = "awstea-settings"
}
