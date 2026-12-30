#!/bin/sh
# Runs inside SeaweedFS. s3.configure prints credentials on stdout.
set -eu
bucket=site-$SITE_WORKTREE
configure() {
    echo "s3.configure $* -apply" | weed shell >/dev/null
}

buckets=$(echo s3.bucket.list | weed shell)
exists() {
    printf '%s\n' "$buckets" | awk '{print $1}' | grep -Fxq "$bucket"
}

if [ "$1" = remove ]; then
    if exists; then echo "s3.bucket.delete -name=$bucket" | weed shell; fi
    users=$(echo s3.config.show | weed shell)
    if printf '%s\n' "$users" | awk '{print $1}' | grep -Fxq "$bucket"; then
        configure "-user=anonymous -actions=Read -buckets=$bucket/* -delete"
        configure "-user=$bucket -delete"
    fi
    exit 0
fi

configure "-user=$bucket -actions=Read,Write,List -buckets=$bucket -access_key=$bucket -secret_key=$SITE_STORAGE_SECRET"
configure "-user=anonymous -actions=Read -buckets=$bucket/*"
if ! exists; then echo "s3.bucket.create -name=$bucket -owner=$bucket" | weed shell; fi

curl -fsS --retry 5 --retry-all-errors --aws-sigv4 aws:amz:us-east-1:s3 \
    --user "local-admin:$(cat /tmp/s3-admin)" -X PUT -H 'Content-Type: application/xml' \
    --data-binary @- "http://localhost:8333/$bucket?cors" <<XML
<CORSConfiguration xmlns="http://s3.amazonaws.com/doc/2006-03-01/">
  <CORSRule>
    <AllowedOrigin>https://$DEV_ID.web.localhost</AllowedOrigin>
    <AllowedMethod>GET</AllowedMethod><AllowedMethod>HEAD</AllowedMethod>
    <AllowedMethod>PUT</AllowedMethod><AllowedHeader>*</AllowedHeader>
  </CORSRule>
</CORSConfiguration>
XML
