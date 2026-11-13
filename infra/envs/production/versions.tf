terraform {
  required_version = ">= 1.10.0"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "5.28.1"
    }
    # Community provider sponsored by Neon (https://github.com/kislerdm/terraform-provider-neon).
    neon = {
      source  = "kislerdm/neon"
      version = "0.18.0"
    }
    # Community provider sponsored by Sentry (https://github.com/jianyuan/terraform-provider-sentry).
    sentry = {
      source  = "jianyuan/sentry"
      version = "0.15.8"
    }
  }

  # State lives in a private Backblaze B2 bucket in the EU Central (Amsterdam) region, reached through
  # B2's S3-compatible API. The bucket is created by hand (docs/infra.md): a configuration cannot create
  # the bucket that stores its own state. The access key comes from AWS_ACCESS_KEY_ID and
  # AWS_SECRET_ACCESS_KEY, which infra/tofu.sh sets; backends cannot read variables, and no secret
  # belongs in a file.
  backend "s3" {
    bucket = "stamina-tfstate"
    key    = "production/terraform.tfstate"
    region = "eu-central-003"

    endpoints = {
      s3 = "https://s3.eu-central-003.backblazeb2.com"
    }

    skip_credentials_validation = true
    skip_metadata_api_check     = true
    skip_region_validation      = true
    skip_requesting_account_id  = true
    skip_s3_checksum            = true
    use_path_style              = true

    # No lock object: B2 does not support the conditional writes the lockfile relies on [unverified, see
    # docs/infra.md]. One operator runs apply, and CI only plans, so the risk is two runs at once.
    use_lockfile = false
  }
}

# The API token comes from CLOUDFLARE_API_TOKEN.
provider "cloudflare" {}

# The API key comes from NEON_API_KEY.
provider "neon" {}

# The token comes from SENTRY_AUTH_TOKEN. Stamina's Sentry organisation lives in the EU (de.sentry.io).
provider "sentry" {
  base_url = var.sentry_base_url
}
