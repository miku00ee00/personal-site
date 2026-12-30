\if :remove
  DROP DATABASE IF EXISTS :"name" WITH (FORCE);
  DROP ROLE IF EXISTS :"name";
\else
  \getenv password SITE_DB_PASSWORD
  SELECT format('CREATE ROLE %I LOGIN', :'name')
    WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = :'name') \gexec
  ALTER ROLE :"name" PASSWORD :'password';
  SELECT format('CREATE DATABASE %I OWNER %I', :'name', :'name')
    WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = :'name') \gexec
  REVOKE ALL ON DATABASE :"name" FROM PUBLIC;
\endif
