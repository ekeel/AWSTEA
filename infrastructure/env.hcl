# Environment-specific configuration
locals {
  environment        = "dev"
  aws_region         = "us-east-1"
  aws_account_id     = "123456789012"  # Replace with your account ID
  aft_hub_account_id = "098765432109"  # Replace with AFT hub account ID
  aft_hub_region     = "us-east-1"
  
  # Identity Center configuration
  identity_center_instance_arn = "arn:aws:sso:::instance/ssoins-xxxxxxxxxxxxxxxx"
  identity_store_id           = "d-xxxxxxxxxx"
  
  # Domain configuration
  domain_name = "awstea.example.com"  # Optional: custom domain
  
  # Request source configuration
  enable_web_app_requests  = true
  enable_jira_itsm_requests = true
  
  # Access duration limits (hours)
  min_duration_hours     = 1
  max_duration_hours     = 4
  default_duration_hours = 2
  
  # Jira configuration (if enabled)
  jira_url         = "https://yourcompany.atlassian.net"
  jira_project_key = "AWS"
  
  # Notification configuration
  ses_source_email = "awstea-notifications@example.com"
  
  # Google IdP configuration
  google_idp_client_id = "your-google-client-id.apps.googleusercontent.com"
}
