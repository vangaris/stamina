# Cloudflare: Pages project (web), DNS.

locals {
  dns_enabled = var.zone_id != null
}

# --- Pages -----------------------------------------------------------------------------------------
# Created by scripts/setup-services.sh as a direct-upload project; CI deploys with wrangler, so
# build settings and per-deployment config are not Terraform's business.

import {
  for_each = var.adopt_existing_resources ? { web = var.pages_project_name } : {}
  to       = cloudflare_pages_project.web
  id       = "${var.cloudflare_account_id}/${each.value}"
}

resource "cloudflare_pages_project" "web" {
  account_id        = var.cloudflare_account_id
  name              = var.pages_project_name
  production_branch = var.pages_production_branch

  lifecycle {
    prevent_destroy = true
    ignore_changes  = [build_config, deployment_configs, source]
  }
}

resource "cloudflare_pages_domain" "web" {
  count = local.dns_enabled && var.web_hostname != null ? 1 : 0

  account_id   = var.cloudflare_account_id
  project_name = cloudflare_pages_project.web.name
  name         = var.web_hostname
}

resource "cloudflare_dns_record" "web" {
  count = local.dns_enabled && var.web_hostname != null ? 1 : 0

  zone_id = var.zone_id
  name    = var.web_hostname
  type    = "CNAME"
  content = cloudflare_pages_project.web.subdomain
  proxied = true
  ttl     = 1
  comment = "stamina web (Cloudflare Pages), managed by OpenTofu"
}

resource "cloudflare_dns_record" "extra" {
  for_each = local.dns_enabled ? var.dns_records : {}

  zone_id = var.zone_id
  name    = each.value.name
  type    = each.value.type
  content = each.value.content
  proxied = each.value.proxied
  ttl     = each.value.ttl
  comment = "managed by OpenTofu"
}
