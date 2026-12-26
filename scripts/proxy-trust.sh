#!/bin/sh
set -eu

action=$1
cert=$2
case "$action" in check|trust|untrust) ;; *) exit 2 ;; esac

manual_trust() {
    if [ "$action" != check ]; then
        echo "Manually $action $cert on the browser's host (Windows for WSL)." >&2
    fi
    exit 2
}

# Pass the PEM on stdin so Windows never needs a path into the WSL filesystem.
if [ -n "${WSL_DISTRO_NAME:-}" ] || grep -qi microsoft /proc/sys/kernel/osrelease 2>/dev/null; then
    command -v powershell.exe >/dev/null || manual_trust
    if [ "$action" != check ]; then
        echo "Windows may ask you to confirm the change to your trusted roots." >&2
    fi
    powershell.exe -NoProfile -Command '& {
        param($action)
        $ErrorActionPreference = "Stop"
        $pem = [Console]::In.ReadToEnd() -replace "(?m)^-----.*", ""
        $ca = [Security.Cryptography.X509Certificates.X509Certificate2]::new([Convert]::FromBase64String($pem))
        $store = [Security.Cryptography.X509Certificates.X509Store]::new("Root", "CurrentUser")
        $mode = if ($action -eq "check") { "ReadOnly" } else { "ReadWrite" }
        $store.Open($mode)
        try {
            $found = $store.Certificates.Find("FindByThumbprint", $ca.Thumbprint, $false)
            if ($action -eq "check") { exit [int]($found.Count -eq 0) }
            if ($action -eq "trust" -and !$found.Count) { $store.Add($ca) }
            if ($action -eq "untrust" -and $found.Count) { $store.Remove($ca) }
        } finally { $store.Close() }
    }' "$action" < "$cert"
    exit 0
fi

# Other Caddy installations can have the same root name.
command -v openssl >/dev/null || manual_trust
fingerprint=$(openssl x509 -in "$cert" -noout -fingerprint -sha256)
hash=$(printf '%s' "${fingerprint#*=}" | tr -d :)
if [ "$(uname -s)" = Darwin ]; then
    if [ "$action" != untrust ] && security verify-cert -L -l -p ssl -c "$cert" >/dev/null 2>&1; then
        exit 0
    fi
    if [ "$action" = check ]; then exit 1; fi
    keychain=$(security login-keychain | cut -d '"' -f 2)
    : "${keychain:?Could not find the login keychain.}"
    if [ "$action" = trust ]; then
        security add-trusted-cert -r trustRoot -p ssl -k "$keychain" "$cert"
    else
        certificates=$(security find-certificate -a -Z "$keychain")
        if printf '%s\n' "$certificates" | grep -Fqx "SHA-256 hash: $hash"; then
            security delete-certificate -t -Z "$hash" "$keychain"
        fi
    fi
    exit 0
fi

PATH="$PATH:/usr/sbin:/sbin"
if command -v update-ca-certificates >/dev/null; then
    directory=/usr/local/share/ca-certificates
    set -- update-ca-certificates
    if [ "$action" = untrust ]; then set -- "$@" --fresh; fi
elif command -v update-ca-trust >/dev/null; then
    directory=/etc/pki/ca-trust/source/anchors
    set -- update-ca-trust extract
else
    manual_trust
fi

name="personal-site-$hash"
anchor="$directory/$name.crt"
if [ "$action" = check ]; then
    openssl verify "$cert" >/dev/null 2>&1
elif [ "$action" = trust ] && ! openssl verify "$cert" >/dev/null 2>&1; then
    echo "Adding $anchor to the system trust store with sudo." >&2
    sudo install -m 0644 /dev/stdin "$anchor" < "$cert"
    sudo "$@"
elif [ "$action" = untrust ] && [ -f "$anchor" ]; then
    cmp "$cert" "$anchor"
    echo "Removing $anchor from the system trust store with sudo." >&2
    sudo unlink "$anchor"
    sudo "$@"
fi

# Chromium and Firefox can use their own NSS stores.
for db in "$HOME/.pki/nssdb" "${XDG_DATA_HOME:-$HOME/.local/share}/pki/nssdb" \
    "$HOME"/.mozilla/firefox/* "$HOME"/.config/mozilla/firefox/* "$HOME"/snap/firefox/common/.mozilla/firefox/*; do
    [ -f "$db/cert9.db" ] || continue
    if ! command -v certutil >/dev/null; then
        if [ "$action" != check ]; then
            echo "For browser profiles, install libnss3-tools (Debian/Ubuntu) or nss-tools (Fedora) and rerun just $action." >&2
        fi
        exit 2
    fi
    if stored=$(certutil -d "sql:$db" -L -n "$name" -a 2>/dev/null); then
        if [ "$(printf '%s\n' "$stored" | openssl x509 -noout -fingerprint -sha256)" != "$fingerprint" ]; then
            echo "Unexpected certificate named $name in $db." >&2
            exit 1
        fi
        if [ "$action" = untrust ]; then
            certutil -d "sql:$db" -D -n "$name"
        fi
    elif [ "$action" = trust ]; then
        certutil -d "sql:$db" -A -t 'C,,' -n "$name" -a -i "$cert"
    elif [ "$action" = untrust ]; then
        # A failed lookup can mean the database itself is unreadable.
        certutil -d "sql:$db" -L >/dev/null
    else
        exit 1
    fi
done
