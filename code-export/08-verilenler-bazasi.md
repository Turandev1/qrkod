# Verilənlər bazası: miqrasiyalar, seed, tiplər, RLS testləri

## İstinadlar (kod burada təkrarlanmır)

Bu fayldakı kodun birbaşa və ya dolayı istifadə etdiyi, başqa faylda yerləşən kod:

- [01-ortaq.md](01-ortaq.md): `lib/auth/identifier.ts`, `lib/auth/types.ts`, `lib/env.ts`, `lib/forms.ts`, `lib/i18n/az-tickets.ts`, `lib/i18n/az.ts`, `lib/rbac/permissions.ts`, `lib/supabase/admin.ts`, `lib/tickets/file-rules.ts`, `lib/tickets/perform.ts`, `lib/tickets/status.ts`
- [03-muraciet.md](03-muraciet.md): `lib/tickets/create.ts`

## `lib/supabase/database.types.ts`

```ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "attachments": {
                  Row: {
                    "created_at": string,"id": string,"kind": Database["public"]['Enums']["attachment_kind"],"path": string,"ticket_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind": Database["public"]['Enums']["attachment_kind"],"path": string,"ticket_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["attachment_kind"],"path"?: string,"ticket_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attachments_ticket_id_fkey"
      columns: ["ticket_id"]
isOneToOne: false
      referencedRelation: "tickets"
      referencedColumns: ["id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "address": string,"created_at": string,"deleted_at": string | null,"id": string,"lat": number | null,"lng": number | null,"name": string,"phone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address": string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"lat"?: number | null,"lng"?: number | null,"name": string,"phone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"lat"?: number | null,"lng"?: number | null,"name"?: string,"phone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"equipment": {
                  Row: {
                    "code": string,"created_at": string,"customer_id": string,"deleted_at": string | null,"id": string,"model": string | null,"owner_company_id": string,"qr_token": string,"serial_number": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code"?: string,"created_at"?: string,"customer_id": string,"deleted_at"?: string | null,"id"?: string,"model"?: string | null,"owner_company_id": string,"qr_token"?: string,"serial_number"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"customer_id"?: string,"deleted_at"?: string | null,"id"?: string,"model"?: string | null,"owner_company_id"?: string,"qr_token"?: string,"serial_number"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "equipment_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "equipment_owner_company_id_fkey"
      columns: ["owner_company_id"]
isOneToOne: false
      referencedRelation: "owner_companies"
      referencedColumns: ["id"]
    }
                  ]
                },"outbox": {
                  Row: {
                    "attempts": number,"channel": string,"created_at": string,"event": string,"id": string,"payload": NonNullable<Json>,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"channel": string,"created_at"?: string,"event": string,"id"?: string,"payload": NonNullable<Json>,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "attempts"?: number,"channel"?: string,"created_at"?: string,"event"?: string,"id"?: string,"payload"?: NonNullable<Json>,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"owner_companies": {
                  Row: {
                    "created_at": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"permissions": {
                  Row: {
                    "key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string
                  }
                  Update: {
                    "key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"full_name": string,"id": string,"is_active": boolean,"phone": string | null,"role_id": string,"telegram_chat_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"full_name": string,"id": string,"is_active"?: boolean,"phone"?: string | null,"role_id": string,"telegram_chat_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"full_name"?: string,"id"?: string,"is_active"?: boolean,"phone"?: string | null,"role_id"?: string,"telegram_chat_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_role_id_fkey"
      columns: ["role_id"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["id"]
    }
                  ]
                },"rate_limits": {
                  Row: {
                    "created_at": string,"id": number,"key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"key": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"role_permissions": {
                  Row: {
                    "permission_key": string,"role_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "permission_key": string,"role_id": string
                  }
                  Update: {
                    "permission_key"?: string,"role_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "role_permissions_permission_key_fkey"
      columns: ["permission_key"]
isOneToOne: false
      referencedRelation: "permissions"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "role_permissions_role_id_fkey"
      columns: ["role_id"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["id"]
    }
                  ]
                },"roles": {
                  Row: {
                    "id": string,"is_admin_level": boolean,"is_protected": boolean,"key": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"is_admin_level"?: boolean,"is_protected"?: boolean,"key": string,"name": string
                  }
                  Update: {
                    "id"?: string,"is_admin_level"?: boolean,"is_protected"?: boolean,"key"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"ticket_events": {
                  Row: {
                    "actor_id": string | null,"created_at": string,"event": string,"id": string,"new_status": Database["public"]['Enums']["ticket_status"] | null,"note": string | null,"old_status": Database["public"]['Enums']["ticket_status"] | null,"technician_id": string | null,"ticket_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"created_at"?: string,"event": string,"id"?: string,"new_status"?: Database["public"]['Enums']["ticket_status"] | null,"note"?: string | null,"old_status"?: Database["public"]['Enums']["ticket_status"] | null,"technician_id"?: string | null,"ticket_id": string
                  }
                  Update: {
                    "actor_id"?: string | null,"created_at"?: string,"event"?: string,"id"?: string,"new_status"?: Database["public"]['Enums']["ticket_status"] | null,"note"?: string | null,"old_status"?: Database["public"]['Enums']["ticket_status"] | null,"technician_id"?: string | null,"ticket_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ticket_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ticket_events_technician_id_fkey"
      columns: ["technician_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ticket_events_ticket_id_fkey"
      columns: ["ticket_id"]
isOneToOne: false
      referencedRelation: "tickets"
      referencedColumns: ["id"]
    }
                  ]
                },"tickets": {
                  Row: {
                    "accepted_at": string | null,"assigned_at": string | null,"cancelled_at": string | null,"closed_at": string | null,"completed_at": string | null,"contact_phone": string,"created_at": string,"customer_id": string,"deleted_at": string | null,"description": string | null,"equipment_id": string,"external_ref": string | null,"fault_type": Database["public"]['Enums']["fault_type"],"id": string,"number": number,"source": string,"status": Database["public"]['Enums']["ticket_status"],"technician_id": string | null,"updated_at": string,"work_done": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"assigned_at"?: string | null,"cancelled_at"?: string | null,"closed_at"?: string | null,"completed_at"?: string | null,"contact_phone": string,"created_at"?: string,"customer_id": string,"deleted_at"?: string | null,"description"?: string | null,"equipment_id": string,"external_ref"?: string | null,"fault_type": Database["public"]['Enums']["fault_type"],"id"?: string,"number"?: never,"source"?: string,"status"?: Database["public"]['Enums']["ticket_status"],"technician_id"?: string | null,"updated_at"?: string,"work_done"?: string | null
                  }
                  Update: {
                    "accepted_at"?: string | null,"assigned_at"?: string | null,"cancelled_at"?: string | null,"closed_at"?: string | null,"completed_at"?: string | null,"contact_phone"?: string,"created_at"?: string,"customer_id"?: string,"deleted_at"?: string | null,"description"?: string | null,"equipment_id"?: string,"external_ref"?: string | null,"fault_type"?: Database["public"]['Enums']["fault_type"],"id"?: string,"number"?: never,"source"?: string,"status"?: Database["public"]['Enums']["ticket_status"],"technician_id"?: string | null,"updated_at"?: string,"work_done"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "tickets_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tickets_equipment_id_fkey"
      columns: ["equipment_id"]
isOneToOne: false
      referencedRelation: "equipment"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tickets_technician_id_fkey"
      columns: ["technician_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_permissions": {
                  Row: {
                    "granted": boolean,"permission_key": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "granted": boolean,"permission_key": string,"user_id": string
                  }
                  Update: {
                    "granted"?: boolean,"permission_key"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_permissions_permission_key_fkey"
      columns: ["permission_key"]
isOneToOne: false
      referencedRelation: "permissions"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "user_permissions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "assignable_technicians":
{ Args: Record<PropertyKey, never>; Returns: {
              "full_name": string,"id": string,"phone": string
            }[]
                           },
"can_manage_role":
{ Args: { "target_role_id": string }; Returns: boolean
                           },
"can_manage_user":
{ Args: { "target_id": string }; Returns: boolean
                           },
"change_ticket":
{ Args: { "p_actor_id": string,"p_event": string,"p_expected_status": Database["public"]['Enums']["ticket_status"],"p_expected_technician"?: string,"p_new_status"?: Database["public"]['Enums']["ticket_status"],"p_note"?: string,"p_technician_id"?: string,"p_ticket_id": string,"p_work_done"?: string }; Returns: boolean
                           },
"create_ticket":
{ Args: { "p_contact_phone": string,"p_description"?: string,"p_external_ref"?: string,"p_fault_type": Database["public"]['Enums']["fault_type"],"p_files"?: Json,"p_id": string,"p_qr_token": string,"p_source"?: string }; Returns: number
                           },
"has_permission":
{ Args: { "perm": string }; Returns: boolean
                           },
"is_active_user":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"my_permissions":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"permissions_of":
{ Args: { "target_id": string }; Returns: string[]
                           },
"revoke_sessions":
{ Args: { "target_id": string }; Returns: undefined
                           },
"take_rate_limit":
{ Args: { "limit_key": string,"max_hits": number,"window_seconds": number }; Returns: boolean
                           }
          }
          Enums: {
            "attachment_kind": "photo"|"video","fault_type": "not_cooling"|"compressor"|"lighting"|"door"|"leaking"|"other","ticket_status": "new"|"accepted"|"assigned"|"on_the_way"|"in_repair"|"waiting_parts"|"awaiting_confirmation"|"closed"|"cancelled"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "attachment_kind": ["photo", "video"],"fault_type": ["not_cooling", "compressor", "lighting", "door", "leaking", "other"],"ticket_status": ["new", "accepted", "assigned", "on_the_way", "in_repair", "waiting_parts", "awaiting_confirmation", "closed", "cancelled"]
          }
        }
} as const
```

## `supabase/config.jsonc`

```jsonc
{
  "$schema": "https://supabase.com/schemas/config/v1.json",
  // For detailed configuration reference documentation, visit:
  // https://supabase.com/docs/guides/local-development/cli/config
  // A string used to distinguish different Supabase projects on the same host. Defaults to the
  // working directory name when running `supabase init`.
  "project_id": "qrkodservis",

  "api": {
    "enabled": true,
    // Port to use for the API URL.
    "port": 54321,
    // Schemas to expose in your API. Tables, views and stored procedures in this schema will get API
    // endpoints. `public` and `graphql_public` schemas are included by default.
    "schemas": ["public", "graphql_public"],
    // Extra schemas to add to the search_path of every request.
    "extra_search_path": ["public", "extensions"],
    // The maximum number of rows returned from a view, table, or stored procedure. Limits payload size
    // for accidental or malicious requests.
    "max_rows": 1000,
    // The maximum number of connections in the local PostgREST database pool. Left unset, the default
    // pool size is unchanged.
    // "db_pool": 10,
    // Controls whether new tables, views, sequences and functions created in the `public` schema by
    // `postgres` are reachable through the Data API roles (`anon`, `authenticated`, `service_role`)
    // without explicit GRANTs, matching the cloud default. Set to `false` to require explicit GRANTs
    // instead. Left unset, a fresh project falls back to `true`.
    // "auto_expose_new_tables": true,

    "tls": {
      // Enable HTTPS endpoints locally using a self-signed certificate.
      "enabled": false,
      // Paths to self-signed certificate pair.
      // "cert_path": "../certs/my-cert.pem",
      // "key_path": "../certs/my-key.pem",
    }
  },

  "db": {
    // Port to use for the local database URL.
    "port": 54322,
    // Port used by db diff command to initialize the shadow database.
    "shadow_port": 54320,
    // Maximum amount of time to wait for health check when starting the local database.
    "health_timeout": "2m",
    // The database major version to use. This has to be the same as your remote database's. Run `SHOW
    // server_version;` on the remote database to check.
    "major_version": 17,
    // OrioleDB version to use as the Postgres storage engine. Leave empty to use the default engine.
    "orioledb_version": "",

    "pooler": {
      "enabled": false,
      // Port to use for the local connection pooler.
      "port": 54329,
      // Specifies when a server connection can be reused by other clients.
      // Configure one of the supported pooler modes: `transaction`, `session`.
      "pool_mode": "transaction",
      // How many server connections to allow per user/database pair.
      "default_pool_size": 20,
      // Maximum number of client connections allowed.
      "max_client_conn": 100
    },

    // "vault": {
    //   "secret_key": "env(SECRET_VALUE)"
    // },

    "migrations": {
      // If disabled, migrations will be skipped during a db push or reset.
      "enabled": true,
      // Specifies an ordered list of schema files, directories, or glob patterns that describe your database.
      // Supports paths relative to supabase directory: "./schemas/*.sql", "./database".
      "schema_paths": []
    },

    "seed": {
      // If enabled, seeds the database after migrations during a db reset.
      "enabled": true,
      // Specifies an ordered list of seed files to load during db reset.
      // Supports glob patterns relative to supabase directory: "./seeds/*.sql"
      "sql_paths": ["./seed.sql"]
    },

    "network_restrictions": {
      // Enable management of network restrictions.
      "enabled": false,
      // List of IPv4 CIDR blocks allowed to connect to the database.
      // Defaults to allow all IPv4 connections. Set empty array to block all IPs.
      "allowed_cidrs": ["0.0.0.0/0"],
      // List of IPv6 CIDR blocks allowed to connect to the database.
      // Defaults to allow all IPv6 connections. Set empty array to block all IPs.
      "allowed_cidrs_v6": ["::/0"]
    },

    // Uncomment to reject non-secure connections to the database.
    // "ssl_enforcement": {
    //   "enabled": true
    // },
  },

  "realtime": {
    "enabled": false,
    // Bind realtime via either IPv4 or IPv6. (default: IPv4)
    // "ip_version": "IPv6",
    // The maximum length in bytes of HTTP request headers. (default: 4096)
    // "max_header_length": 4096,
  },

  "studio": {
    "enabled": false,
    // Port to use for Supabase Studio.
    "port": 54323,
    // External URL of the API server that frontend connects to.
    "api_url": "http://127.0.0.1",
    // OpenAI API Key to use for Supabase AI in the Supabase Studio.
    "openai_api_key": "env(OPENAI_API_KEY)"
  },

  // Email testing server. Emails sent with the local dev setup are not actually sent - rather, they
  // are monitored, and you can view the emails that would have been sent from the web interface.
  "local_smtp": {
    "enabled": false,
    // Port to use for the email testing server web interface.
    "port": 54324,
    // Uncomment to expose additional ports for testing user applications that send emails.
    // "smtp_port": 54325,
    // "pop3_port": 54326,
    // "admin_email": "admin@email.com",
    // "sender_name": "Admin",
  },

  "storage": {
    "enabled": true,
    // The maximum file size allowed (e.g. "5MB", "500KB").
    "file_size_limit": "50MiB",

    // Uncomment to configure local storage buckets
    // "buckets": {
    //   "images": {
    //     "public": false,
    //     "file_size_limit": "50MiB",
    //     "allowed_mime_types": ["image/png", "image/jpeg"],
    //     "objects_path": "./images"
    //   }
    // },

    // Allow connections via S3 compatible clients
    "s3_protocol": {
      "enabled": true
    },

    // Image transformation API is available to Supabase Pro plan.
    // "image_transformation": {
    //   "enabled": true
    // },

    // Store analytical data in S3 for running ETL jobs over Iceberg Catalog
    // This feature is only available on the hosted platform.
    "analytics": {
      "enabled": false,
      "max_namespaces": 5,
      "max_tables": 10,
      "max_catalogs": 2,

      // Analytics Buckets is available to Supabase Pro plan.
      // "buckets": {
      //   "my-warehouse": {}
      // },
    },

    // Store vector embeddings in S3 for large and durable datasets
    "vector": {
      "enabled": true,
      "max_buckets": 10,
      "max_indexes": 5,

      // Vector Buckets is available to Supabase Pro plan.
      // "buckets": {
      //   "documents-openai": {}
      // },
    }
  },

  "auth": {
    "enabled": true,
    // The base URL of your website. Used as an allow-list for redirects and for constructing URLs used
    // in emails.
    "site_url": "http://127.0.0.1:3000",
    // The public URL that Auth serves on. Defaults to the API external URL with `/auth/v1` appended.
    // "external_url": "",
    // A list of *exact* URLs that auth providers are permitted to redirect to post authentication.
    "additional_redirect_urls": ["https://127.0.0.1:3000"],
    // How long tokens are valid for, in seconds. Defaults to 3600 (1 hour), maximum 604,800 (1 week).
    "jwt_expiry": 3600,
    // JWT issuer URL. If not set, defaults to auth.external_url.
    // "jwt_issuer": "",
    // Path to JWT signing key. DO NOT commit your signing keys file to git.
    // "signing_keys_path": "./signing_keys.json",
    // If disabled, the refresh token will never expire.
    "enable_refresh_token_rotation": true,
    // Allows refresh tokens to be reused after expiry, up to the specified interval in seconds.
    // Requires enable_refresh_token_rotation = true.
    "refresh_token_reuse_interval": 10,
    // Allow/disallow new user signups to your project. Existing users can still sign in.
    "enable_signup": false,
    // Allow/disallow anonymous sign-ins to your project.
    "enable_anonymous_sign_ins": false,
    // Allow/disallow testing manual linking of accounts
    "enable_manual_linking": false,
    // Passwords shorter than this value will be rejected as weak. Minimum 6, recommended 8 or more.
    "minimum_password_length": 8,
    // Passwords that do not meet the following requirements will be rejected as weak. Supported values
    // are: `letters_digits`, `lower_upper_letters_digits`, `lower_upper_letters_digits_symbols`
    "password_requirements": "",

    // Configure passkey sign-ins.
    // "passkey": {
    //   "enabled": false
    // },

    // Configure WebAuthn relying party settings (required when passkey is enabled).
    // "webauthn": {
    //   "rp_display_name": "Supabase",
    //   "rp_id": "localhost",
    //   "rp_origins": ["http://127.0.0.1:3000"]
    // },

    "rate_limit": {
      // Number of emails that can be sent per hour. Requires auth.email.smtp to be enabled.
      "email_sent": 2,
      // Number of SMS messages that can be sent per hour. Requires auth.sms to be enabled.
      "sms_sent": 30,
      // Number of anonymous sign-ins that can be made per hour per IP address. Requires enable_anonymous_sign_ins = true.
      "anonymous_users": 30,
      // Number of sessions that can be refreshed in a 5 minute interval per IP address.
      "token_refresh": 150,
      // Number of sign up and sign-in requests that can be made in a 5 minute interval per IP address (excludes anonymous users).
      "sign_in_sign_ups": 30,
      // Number of OTP / Magic link verifications that can be made in a 5 minute interval per IP address.
      "token_verifications": 30,
      // Number of Web3 logins that can be made in a 5 minute interval per IP address.
      "web3": 30
    },

    // Configure one of the supported captcha providers: `hcaptcha`, `turnstile`.
    // "captcha": {
    //   "enabled": true,
    //   "provider": "hcaptcha",
    //   "secret": ""
    // },

    "email": {
      // Allow/disallow the email provider. When false, users can't sign up or sign in with email.
      // To block new signups only, set enable_signup = false under [auth] instead.
      "enabled": true,
      // If enabled, a user will be required to confirm any email change on both the old, and new email
      // addresses. If disabled, only the new email is required to confirm.
      "double_confirm_changes": true,
      // If enabled, users need to confirm their email address before signing in.
      "enable_confirmations": false,
      // If enabled, users will need to reauthenticate or have logged in recently to change their password.
      "secure_password_change": false,
      // If enabled, users will need to provide their current password to change their password, unless
      // they signed in with a one-time password, magic link, or recovery link.
      // "require_current_password": true,
      // Controls the minimum amount of time that must pass before sending another signup confirmation or password reset email.
      "max_frequency": "1s",
      // Number of characters used in the email OTP.
      "otp_length": 6,
      // Number of seconds before the email OTP expires (defaults to 1 hour).
      "otp_expiry": 3600,

      // Use a production-ready SMTP server
      // "smtp": {
      //   "enabled": true,
      //   "host": "smtp.sendgrid.net",
      //   "port": 587,
      //   "user": "apikey",
      //   "pass": "env(SENDGRID_API_KEY)",
      //   "admin_email": "admin@email.com",
      //   "sender_name": "Admin"
      // },

      // Uncomment to customize email template
      // "template": {
      //   "invite": {
      //     "subject": "You have been invited",
      //     "content_path": "./supabase/templates/invite.html"
      //   }
      // },

      // Uncomment to customize notification email template
      // "notification": {
      //   "password_changed": {
      //     "enabled": true,
      //     "subject": "Your password has been changed",
      //     "content_path": "./supabase/templates/password_changed_notification.html"
      //   }
      // },
    },

    "sms": {
      // Allow/disallow the phone provider. When false, users can't sign up or sign in with SMS.
      // To block new signups only, set enable_signup = false under [auth] instead.
      "enabled": false,
      // If enabled, users need to confirm their phone number before signing in.
      "enable_confirmations": false,
      // Template for sending OTP to users
      "template": "Your code is {{ .Code }}",
      // Controls the minimum amount of time that must pass before sending another sms otp.
      "max_frequency": "5s",

      // Use pre-defined map of phone number to OTP for testing.
      // Keys are the phone number with country code and without the + prefix.
      // "test_otp": {
      //   "14152127777": "123456"
      // },

      // Configure one of the supported SMS providers: `twilio`, `twilio_verify`, `messagebird`, `textlocal`, `vonage`.
      "twilio": {
        "enabled": false,
        "account_sid": "",
        "message_service_sid": "",
        // DO NOT commit your Twilio auth token to git. Use environment variable substitution instead:
        "auth_token": "env(SUPABASE_AUTH_SMS_TWILIO_AUTH_TOKEN)"
      }
    },

    // Configure logged in session timeouts.
    // "sessions": {
    //   // Force log out after the specified duration.
    //   "timebox": "24h",
    //   // Force log out if the user has been inactive longer than the specified duration.
    //   "inactivity_timeout": "8h"
    // },

    // This hook runs before a new user is created and allows developers to reject the request based on the incoming user object.
    // "hook": {
    //   "before_user_created": {
    //     "enabled": true,
    //     "uri": "pg-functions://postgres/auth/before-user-created-hook"
    //   },
    //   // This hook runs before a token is issued and allows you to add additional claims based on the authentication method used.
    //   "custom_access_token": {
    //     "enabled": true,
    //     "uri": "pg-functions://<database>/<schema>/<hook_name>"
    //   }
    // },

    // Multi-factor-authentication is available to Supabase Pro plan.
    "mfa": {
      // Control how many MFA factors can be enrolled at once per user.
      "max_enrolled_factors": 10,

      // Control MFA via App Authenticator (TOTP)
      "totp": {
        "enroll_enabled": false,
        "verify_enabled": false
      },

      // Configure MFA via Phone Messaging
      "phone": {
        "enroll_enabled": false,
        "verify_enabled": false,
        "otp_length": 6,
        "template": "Your code is {{ .Code }}",
        "max_frequency": "5s"
      },

      // Configure MFA via WebAuthn
      // "web_authn": {
      //   "enroll_enabled": true,
      //   "verify_enabled": true
      // },
    },

    // Use an external OAuth provider. The full list of providers are: `apple`, `azure`, `bitbucket`,
    // `discord`, `facebook`, `github`, `gitlab`, `google`, `keycloak`, `linkedin_oidc`, `notion`, `twitch`,
    // `twitter`, `x`, `slack_oidc`, `spotify`, `workos`, `zoom`.
    "external": {
      "apple": {
        "enabled": false,
        "client_id": "",
        // DO NOT commit your OAuth provider secret to git. Use environment variable substitution instead:
        "secret": "env(SUPABASE_AUTH_EXTERNAL_APPLE_SECRET)",
        // Overrides the default auth callback URL derived from auth.external_url.
        "redirect_uri": "",
        // Overrides the default auth provider URL. Used to support self-hosted gitlab, single-tenant Azure,
        // or any other third-party OIDC providers.
        "url": "",
        // If enabled, the nonce check will be skipped. Required for local sign in with Google auth.
        "skip_nonce_check": false,
        // If enabled, it will allow the user to successfully authenticate when the provider does not return an email address.
        "email_optional": false
      }
    },

    // Allow Solana wallet holders to sign in to your project via the Sign in with Solana (SIWS) standard.
    // You can configure "web3" rate limit in the [auth.rate_limit] section and set up [auth.captcha] if self-hosting.
    "web3": {
      "solana": {
        "enabled": false
      },

      // Allow Ethereum wallet holders to sign in to your project via the Sign in with Ethereum (SIWE, EIP-4361) standard.
      // "ethereum": {
      //   "enabled": true
      // },
    },

    // Use Firebase Auth as a third-party provider alongside Supabase Auth.
    "third_party": {
      "firebase": {
        "enabled": false,
        // "project_id": "my-firebase-project",
      },

      // Use Auth0 as a third-party provider alongside Supabase Auth.
      "auth0": {
        "enabled": false,
        // "tenant": "my-auth0-tenant",
        // "tenant_region": "us",
      },

      // Use AWS Cognito (Amplify) as a third-party provider alongside Supabase Auth.
      "aws_cognito": {
        "enabled": false,
        // "user_pool_id": "my-user-pool-id",
        // "user_pool_region": "us-east-1",
      },

      // Use Clerk as a third-party provider alongside Supabase Auth.
      "clerk": {
        "enabled": false,
        // Obtain from https://clerk.com/setup/supabase
        // "domain": "example.clerk.accounts.dev",
      }
    },

    // OAuth server configuration
    "oauth_server": {
      // Enable OAuth server functionality
      "enabled": false,
      // Path for OAuth consent flow UI
      "authorization_url_path": "/oauth/consent",
      // Allow dynamic client registration
      "allow_dynamic_registration": false
    }
  },

  "edge_runtime": {
    "enabled": false,
    // Supported request policies: `oneshot`, `per_worker`.
    // `per_worker` (default) — enables hot reload during local development.
    // `oneshot` — fallback mode if hot reload causes issues (e.g. in large repos or with symlinks).
    "policy": "per_worker",
    // Port to attach the Chrome inspector for debugging edge functions.
    "inspector_port": 8083,
    // The Deno major version to use.
    "deno_version": 2,

    // "secrets": {
    //   "secret_key": "env(SECRET_VALUE)"
    // },
  },

  "analytics": {
    "enabled": false,
    "port": 54327,
    // Configure one of the supported backends: `postgres`, `bigquery`.
    "backend": "postgres"
  },

  // Experimental features may be deprecated any time
  "experimental": {
    // Configures S3 bucket URL, eg. <bucket_name>.s3-<region>.amazonaws.com
    "s3_host": "env(S3_HOST)",
    // Configures S3 bucket region, eg. us-east-1
    "s3_region": "env(S3_REGION)",
    // Configures AWS_ACCESS_KEY_ID for S3 bucket
    "s3_access_key": "env(S3_ACCESS_KEY)",
    // Configures AWS_SECRET_ACCESS_KEY for S3 bucket
    "s3_secret_key": "env(S3_SECRET_KEY)",

    // pg-delta is the schema diff engine for db diff / db pull.
    // Set enabled = false to fall back to the legacy migra engine.
    "pgdelta": {
      "enabled": true,
      // Directory under `supabase/` where declarative files are written.
      // "declarative_schema_path": "./schemas",
      // JSON string passed through to pg-delta SQL formatting. When omitted, SQL is
      // formatted with uppercase keywords, indent 2, max width 180, trailing commas,
      // and column/key alignment. Set to "null" to emit raw, unformatted SQL.
      // "format_options": "{\"keywordCase\":\"upper\",\"indent\":2,\"maxWidth\":180,\"commaStyle\":\"trailing\"}",
    }
  }
}
```

## `supabase/migrations/20261204000001_schema.sql`

```sql
-- Tables, triggers and reference data. Access rules are in the next migration.

-- Nothing created from here on is open to anon or authenticated unless a migration grants it.
-- Execute on functions is granted to PUBLIC globally, so that default is revoked without a schema.
alter default privileges for role postgres revoke execute on functions from public;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated;
alter default privileges for role postgres in schema public grant all on tables to service_role;
alter default privileges for role postgres in schema public grant all on sequences to service_role;
alter default privileges for role postgres in schema public grant all on functions to service_role;

create extension if not exists pgcrypto with schema extensions;

create type public.ticket_status as enum (
  'new', 'accepted', 'assigned', 'on_the_way', 'in_repair', 'waiting_parts',
  'awaiting_confirmation', 'closed', 'cancelled'
);
create type public.fault_type as enum (
  'not_cooling', 'compressor', 'lighting', 'door', 'leaking', 'other'
);
create type public.attachment_kind as enum ('photo', 'video');

create table public.owner_companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  is_protected boolean not null default false,
  is_admin_level boolean not null default false
);

create table public.permissions (
  key text primary key
);

create table public.role_permissions (
  role_id uuid not null references public.roles on delete cascade,
  permission_key text not null references public.permissions on delete cascade,
  primary key (role_id, permission_key)
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  phone text unique check (phone ~ '^\+994[0-9]{9}$'),
  role_id uuid not null references public.roles,
  telegram_chat_id text,
  is_active boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- granted = false takes away a permission the role has.
create table public.user_permissions (
  user_id uuid not null references public.profiles on delete cascade,
  permission_key text not null references public.permissions on delete cascade,
  granted boolean not null,
  primary key (user_id, permission_key)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  phone text,
  lat double precision,
  lng double precision,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create sequence public.equipment_code_seq;

create table public.equipment (
  id uuid primary key default gen_random_uuid(),
  code text not null unique
    default 'AZ-' || lpad(nextval('public.equipment_code_seq')::text, 6, '0'),
  -- Printed on the fridge as /s/<qr_token>.
  qr_token text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  model text,
  serial_number text,
  customer_id uuid not null references public.customers,
  owner_company_id uuid not null references public.owner_companies,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter sequence public.equipment_code_seq owned by public.equipment.code;

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001) unique,
  equipment_id uuid not null references public.equipment,
  -- The store at the time of opening; the equipment may move later.
  customer_id uuid not null references public.customers,
  fault_type public.fault_type not null,
  description text,
  contact_phone text not null,
  status public.ticket_status not null default 'new',
  technician_id uuid references public.profiles,
  work_done text,
  source text not null default 'qr',
  external_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  accepted_at timestamptz,
  assigned_at timestamptz,
  completed_at timestamptz,
  closed_at timestamptz,
  cancelled_at timestamptz,
  deleted_at timestamptz
);
create unique index tickets_one_open_per_equipment on public.tickets (equipment_id)
  where status not in ('closed', 'cancelled') and deleted_at is null;
create index tickets_technician_id_idx on public.tickets (technician_id);
create index tickets_status_idx on public.tickets (status);
create index tickets_created_at_idx on public.tickets (created_at);
create index tickets_customer_id_idx on public.tickets (customer_id);

create table public.ticket_events (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets,
  event text not null,
  old_status public.ticket_status,
  new_status public.ticket_status,
  -- Null for public requests.
  actor_id uuid references public.profiles,
  note text,
  created_at timestamptz not null default now()
);
create index ticket_events_ticket_id_idx on public.ticket_events (ticket_id);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets,
  path text not null unique,
  kind public.attachment_kind not null,
  created_at timestamptz not null default now()
);
create index attachments_ticket_id_idx on public.attachments (ticket_id);

create table public.outbox (
  id uuid primary key default gen_random_uuid(),
  event text not null,
  channel text not null,
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  attempts int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end
$$;

create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.customers
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.equipment
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.tickets
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.outbox
  for each row execute function public.set_updated_at();

-- Reference data (needed in production too).

insert into public.owner_companies (name) values ('Sahib şirkət');

insert into public.roles (key, name, is_protected, is_admin_level) values
  ('super_admin', 'Super admin', true, true),
  ('admin', 'Admin', false, true),
  ('dispatcher', 'Dispetçer', false, false),
  ('technician', 'Texnik', false, false);

-- Must match PERMISSIONS and ROLE_PERMISSIONS in lib/rbac/permissions.ts.
insert into public.permissions (key) values
  ('tickets.view'), ('tickets.accept'), ('tickets.assign'), ('tickets.cancel'),
  ('tickets.close'), ('tickets.note'), ('tickets.work'),
  ('users.view'), ('users.create'), ('users.edit'), ('users.delete'), ('users.manage_admins'),
  ('customers.view'), ('customers.create'), ('customers.edit'), ('customers.delete'),
  ('equipment.view'), ('equipment.create'), ('equipment.edit'), ('equipment.delete'),
  ('equipment.print_qr'),
  ('reports.view');

insert into public.role_permissions (role_id, permission_key)
select r.id, p.key
from public.roles r
join public.permissions p on case r.key
  when 'super_admin' then p.key <> 'tickets.work'
  when 'admin' then p.key not in ('tickets.work', 'users.manage_admins')
  when 'dispatcher' then p.key in (
    'tickets.view', 'tickets.accept', 'tickets.assign', 'tickets.cancel',
    'tickets.close', 'tickets.note', 'customers.view', 'equipment.view')
  when 'technician' then p.key = 'tickets.work'
end;
```

## `supabase/migrations/20261204000002_access.sql`

```sql
-- Permission functions, privileges and Row Level Security.

-- Effective permissions of the signed-in user; nothing for a deactivated or archived one.
-- A user_permissions row wins over the role, except for protected roles, and except that
-- a technician (a role with tickets.work) can never be granted other tickets.* rights:
-- "only own tickets" is fixed.
create function public.my_permissions() returns setof text
language sql stable security definer set search_path = '' as $$
  select p.key
  from public.profiles pr
  join public.roles r on r.id = pr.role_id
  cross join public.permissions p
  left join public.user_permissions up
    on up.user_id = pr.id and up.permission_key = p.key and not r.is_protected
    and not (up.granted and p.key like 'tickets.%' and p.key <> 'tickets.work' and exists (
      select 1 from public.role_permissions w
      where w.role_id = r.id and w.permission_key = 'tickets.work'
    ))
  where pr.id = auth.uid()
    and pr.is_active
    and pr.deleted_at is null
    and coalesce(up.granted, exists (
      select 1 from public.role_permissions rp
      where rp.role_id = r.id and rp.permission_key = p.key
    ))
$$;

create function public.has_permission(perm text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.my_permissions() as mine(key) where mine.key = perm)
$$;

-- May the current user give an account this role (or change an account that has it)?
create function public.can_manage_role(target_role_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.roles r
    where r.id = target_role_id
      and not r.is_protected
      and (public.has_permission('users.create') or public.has_permission('users.edit'))
      and (not r.is_admin_level or public.has_permission('users.manage_admins'))
  )
$$;

create function public.is_active_user() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active and deleted_at is null
  )
$$;

-- Archiving/restoring needs <resource>.delete, any other change <resource>.edit.
-- Security invoker on purpose: current_user tells a user request from service_role and seed.
create function public.guard_archive() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' then
    if new.deleted_at is distinct from old.deleted_at
      and not public.has_permission(tg_argv[0] || '.delete') then
      raise insufficient_privilege using message = 'permission required: ' || tg_argv[0] || '.delete';
    end if;
    if (pg_catalog.to_jsonb(new) - array['deleted_at', 'updated_at'])
        is distinct from (pg_catalog.to_jsonb(old) - array['deleted_at', 'updated_at'])
      and not public.has_permission(tg_argv[0] || '.edit') then
      raise insufficient_privilege using message = 'permission required: ' || tg_argv[0] || '.edit';
    end if;
  end if;
  return new;
end
$$;

create trigger guard_archive before update on public.customers
  for each row execute function public.guard_archive('customers');
create trigger guard_archive before update on public.equipment
  for each row execute function public.guard_archive('equipment');

-- Privileges: start from nothing, whatever the platform defaults are.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant usage on schema public to authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all functions in schema public to service_role;

grant execute on function
  public.my_permissions(),
  public.has_permission(text),
  public.can_manage_role(uuid),
  public.is_active_user()
to authenticated;

grant select on
  public.owner_companies, public.roles, public.permissions, public.role_permissions,
  public.user_permissions, public.profiles, public.customers, public.equipment,
  public.tickets, public.ticket_events, public.attachments
to authenticated;

-- Column grants: id, qr_token and timestamps are never chosen by users.
grant insert (name, address, phone, lat, lng) on public.customers to authenticated;
grant update (name, address, phone, lat, lng, deleted_at) on public.customers to authenticated;
grant insert (code, model, serial_number, customer_id, owner_company_id)
  on public.equipment to authenticated;
grant update (code, model, serial_number, customer_id, owner_company_id, deleted_at)
  on public.equipment to authenticated;
-- The default of equipment.code runs as the inserting user.
grant usage on sequence public.equipment_code_seq to authenticated;

-- Row Level Security.

alter table public.owner_companies enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_permissions enable row level security;
alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.equipment enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_events enable row level security;
alter table public.attachments enable row level security;
alter table public.outbox enable row level security; -- no policies: server only

create policy select_active on public.roles for select to authenticated
  using ((select public.is_active_user()));
create policy select_active on public.permissions for select to authenticated
  using ((select public.is_active_user()));
create policy select_active on public.role_permissions for select to authenticated
  using ((select public.is_active_user()));

create policy select_own_or_users_view on public.user_permissions for select to authenticated
  using (
    (user_id = (select auth.uid()) and (select public.is_active_user()))
    or (select public.has_permission('users.view'))
  );

-- The own row stays visible so the app can notice deactivation.
create policy select_own_or_staff on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or (select public.has_permission('users.view'))
    or (select public.has_permission('tickets.view'))
  );

create policy select_equipment_view on public.owner_companies for select to authenticated
  using ((select public.has_permission('equipment.view')));

-- Technicians also see the customers and equipment of their own tickets.
create policy select_view_or_own_ticket on public.customers for select to authenticated
  using (
    (select public.has_permission('customers.view'))
    or ((select public.has_permission('tickets.work')) and exists (
      select 1 from public.tickets t
      where t.customer_id = customers.id and t.technician_id = (select auth.uid())
    ))
  );
create policy insert_create on public.customers for insert to authenticated
  with check ((select public.has_permission('customers.create')));
-- Which of the two permissions a change needs is decided by the guard_archive trigger.
create policy update_edit_or_delete on public.customers for update to authenticated
  using (
    (select public.has_permission('customers.edit'))
    or (select public.has_permission('customers.delete'))
  );

create policy select_view_or_own_ticket on public.equipment for select to authenticated
  using (
    (select public.has_permission('equipment.view'))
    or ((select public.has_permission('tickets.work')) and exists (
      select 1 from public.tickets t
      where t.equipment_id = equipment.id and t.technician_id = (select auth.uid())
    ))
  );
create policy insert_create on public.equipment for insert to authenticated
  with check ((select public.has_permission('equipment.create')));
create policy update_edit_or_delete on public.equipment for update to authenticated
  using (
    (select public.has_permission('equipment.edit'))
    or (select public.has_permission('equipment.delete'))
  );

-- Tickets are written by the server only.
create policy select_view_or_own on public.tickets for select to authenticated
  using (
    (select public.has_permission('tickets.view'))
    or (technician_id = (select auth.uid()) and (select public.has_permission('tickets.work')))
  );

-- Visible exactly when the parent ticket is (the subquery is subject to the tickets policy).
create policy select_with_ticket on public.ticket_events for select to authenticated
  using (exists (select 1 from public.tickets t where t.id = ticket_events.ticket_id));
create policy select_with_ticket on public.attachments for select to authenticated
  using (exists (select 1 from public.tickets t where t.id = attachments.ticket_id));
```

## `supabase/migrations/20261204000003_user_management.sql`

```sql
-- What account management (M2) needs on top of the M1 access rules.

-- Effective permissions of any user, whether or not the account is active, so that
-- reactivating one can be judged by what it would be able to do. Not exposed to users.
create function public.permissions_of(target_id uuid) returns setof text
language sql stable security definer set search_path = '' as $$
  select p.key
  from public.profiles pr
  join public.roles r on r.id = pr.role_id
  cross join public.permissions p
  left join public.user_permissions up
    on up.user_id = pr.id and up.permission_key = p.key and not r.is_protected
    and not (up.granted and p.key like 'tickets.%' and p.key <> 'tickets.work' and exists (
      select 1 from public.role_permissions w
      where w.role_id = r.id and w.permission_key = 'tickets.work'
    ))
  where pr.id = target_id
    and coalesce(up.granted, exists (
      select 1 from public.role_permissions rp
      where rp.role_id = r.id and rp.permission_key = p.key
    ))
$$;

create or replace function public.my_permissions() returns setof text
language sql stable security definer set search_path = '' as $$
  select mine.key
  from public.permissions_of(auth.uid()) as mine(key)
  where public.is_active_user()
$$;

-- May the current user change this existing account (name, phone, role, password, active)?
-- A new role for it is checked separately with can_manage_role.
-- Nobody manages their own account or a protected one. An account that can manage users
-- counts as an admin, and nobody manages an account that can do more than they can
-- (tickets.work aside, which only technicians have).
create function public.can_manage_user(target_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_permission('users.edit') and exists (
    select 1
    from public.profiles pr
    join public.roles r on r.id = pr.role_id
    where pr.id = target_id
      and pr.id <> auth.uid()
      and pr.deleted_at is null
      and not r.is_protected
      and (public.has_permission('users.manage_admins') or (
        not r.is_admin_level
        and not exists (
          select 1 from public.permissions_of(pr.id) as theirs(key)
          where theirs.key in ('users.create', 'users.edit', 'users.delete', 'users.manage_admins')
        )
      ))
      and not exists (
        select 1 from public.permissions_of(pr.id) as theirs(key)
        where theirs.key <> 'tickets.work' and not public.has_permission(theirs.key)
      )
  )
$$;

-- Signs the user out everywhere (deactivation, password reset). Refresh tokens go with
-- the sessions. A ban alone would let old tokens work again once it is lifted.
create function public.revoke_sessions(target_id uuid) returns void
language sql security definer set search_path = '' as $$
  delete from auth.sessions where user_id = target_id
$$;

revoke all on function
  public.permissions_of(uuid),
  public.can_manage_user(uuid),
  public.revoke_sessions(uuid)
from public, anon, authenticated;

grant execute on function public.can_manage_user(uuid) to authenticated;
grant execute on function
  public.permissions_of(uuid),
  public.can_manage_user(uuid),
  public.revoke_sessions(uuid)
to service_role;
```

## `supabase/migrations/20261204000004_archive_rules.sql`

```sql
-- A fridge that is not archived always belongs to a store that is not archived: its QR
-- code opens a page with that store. Enforced here so a direct API request cannot skip it.
-- Security definer: the rule must see every row, whatever the user may read.

create function public.guard_store_archive() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.equipment e where e.customer_id = new.id and e.deleted_at is null
  ) then
    raise restrict_violation using message = 'the store still has equipment';
  end if;
  return new;
end
$$;

create function public.guard_equipment_store() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- The share lock makes this wait for a concurrent archiving of the store, and vice versa.
  perform 1 from public.customers c
    where c.id = new.customer_id and c.deleted_at is null
    for share;
  if not found then
    raise restrict_violation using message = 'the store is archived';
  end if;
  return new;
end
$$;

-- Triggers fire in name order, so the permission check (guard_archive) comes first.
create trigger guard_store_archive before update on public.customers
  for each row when (old.deleted_at is null and new.deleted_at is not null)
  execute function public.guard_store_archive();
create trigger guard_equipment_store before insert or update of customer_id, deleted_at
  on public.equipment
  for each row when (new.deleted_at is null)
  execute function public.guard_equipment_store();
```

## `supabase/migrations/20261204000005_role_ceiling.sql`

```sql
-- As with can_manage_user: nobody gives a role that can do more than they can
-- (tickets.work aside), or they could create such an account and sign in as it.
create or replace function public.can_manage_role(target_role_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.roles r
    where r.id = target_role_id
      and not r.is_protected
      and (public.has_permission('users.create') or public.has_permission('users.edit'))
      and (not r.is_admin_level or public.has_permission('users.manage_admins'))
      and not exists (
        select 1 from public.role_permissions rp
        where rp.role_id = r.id
          and rp.permission_key <> 'tickets.work'
          and not public.has_permission(rp.permission_key)
      )
  )
$$;
```

## `supabase/migrations/20261204000006_tickets.sql`

```sql
-- The ticket cycle (M3). Who may do what is decided on the server (lib/tickets); the functions
-- here make each change and its history row one transaction. All are for service_role only
-- (the default privileges of the first migration give nobody else execute or table access).

-- Private bucket: files go in and out through signed URLs made by the server.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'ticket-files', 'ticket-files', false, 52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm']
);

-- Hits of the public form.
create table public.rate_limits (
  id bigint generated always as identity primary key,
  key text not null,
  created_at timestamptz not null default now()
);
create index rate_limits_key_idx on public.rate_limits (key, created_at);
alter table public.rate_limits enable row level security; -- no policies: server only

-- Counts a hit and returns true, or returns false when the key already has max_hits
-- within the window.
create function public.take_rate_limit(limit_key text, max_hits int, window_seconds int)
returns boolean
language plpgsql set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(limit_key, 0));
  delete from public.rate_limits r
    where r.key = limit_key
      and r.created_at < pg_catalog.now() - pg_catalog.make_interval(secs => window_seconds);
  if (select pg_catalog.count(*) from public.rate_limits r where r.key = limit_key) >= max_hits then
    return false;
  end if;
  insert into public.rate_limits (key) values (limit_key);
  return true;
end
$$;

-- Returns the ticket number, or null when there is no such fridge in use. A second open
-- ticket for the fridge fails on tickets_one_open_per_equipment (23505).
create function public.create_ticket(
  p_id uuid,
  p_qr_token text,
  p_fault_type public.fault_type,
  p_contact_phone text,
  p_description text default null,
  p_source text default 'qr',
  p_external_ref text default null,
  -- [{"path": "...", "kind": "photo" | "video"}]
  p_files jsonb default '[]'
) returns bigint
language plpgsql set search_path = '' as $$
declare
  fridge record;
  new_number bigint;
begin
  -- The share lock makes this wait for a concurrent archiving of the fridge, and vice versa.
  select e.id, e.customer_id into fridge
    from public.equipment e
    join public.customers c on c.id = e.customer_id
    where e.qr_token = p_qr_token and e.deleted_at is null and c.deleted_at is null
    for share of e;
  if not found then
    return null;
  end if;

  insert into public.tickets (
    id, equipment_id, customer_id, fault_type, description, contact_phone, source, external_ref
  ) values (
    p_id, fridge.id, fridge.customer_id, p_fault_type, p_description, p_contact_phone,
    p_source, p_external_ref
  ) returning number into new_number;

  insert into public.attachments (ticket_id, path, kind)
    select p_id, f.path, f.kind::public.attachment_kind
    from pg_catalog.jsonb_to_recordset(p_files) as f(path text, kind text);

  insert into public.ticket_events (ticket_id, event, new_status)
    values (p_id, 'ticket.created', 'new');

  return new_number;
end
$$;

-- Who can be given a ticket.
create function public.assignable_technicians()
returns table (id uuid, full_name text, phone text)
language sql stable set search_path = '' as $$
  select pr.id, pr.full_name, pr.phone
  from public.profiles pr
  where pr.is_active and pr.deleted_at is null
    and exists (
      select 1 from public.permissions_of(pr.id) as theirs(key) where theirs.key = 'tickets.work'
    )
  order by pr.full_name, pr.id
$$;

-- Applies a change decided by the server, only if the ticket is still as the server saw it:
-- returns false otherwise. A null p_new_status leaves the status (a note).
create function public.change_ticket(
  p_ticket_id uuid,
  p_actor_id uuid,
  p_event text,
  p_expected_status public.ticket_status,
  p_expected_technician uuid default null,
  p_new_status public.ticket_status default null,
  p_technician_id uuid default null,
  p_work_done text default null,
  p_note text default null
) returns boolean
language plpgsql set search_path = '' as $$
declare
  current record;
begin
  select t.status, t.technician_id into current
    from public.tickets t
    where t.id = p_ticket_id and t.deleted_at is null
    for update;
  if not found
    or current.status <> p_expected_status
    or current.technician_id is distinct from p_expected_technician then
    return false;
  end if;

  if p_technician_id is not null and not exists (
    select 1 from public.assignable_technicians() a where a.id = p_technician_id
  ) then
    raise check_violation using message = 'not an assignable technician';
  end if;

  if p_new_status is not null then
    update public.tickets t set
      status = p_new_status,
      technician_id = coalesce(p_technician_id, t.technician_id),
      work_done = coalesce(p_work_done, t.work_done),
      accepted_at = case when p_new_status = 'accepted' then pg_catalog.now() else t.accepted_at end,
      assigned_at = case when p_new_status = 'assigned' then pg_catalog.now() else t.assigned_at end,
      completed_at = case when p_new_status = 'awaiting_confirmation'
        then pg_catalog.now() else t.completed_at end,
      closed_at = case when p_new_status = 'closed' then pg_catalog.now() else t.closed_at end,
      cancelled_at = case when p_new_status = 'cancelled'
        then pg_catalog.now() else t.cancelled_at end
    where t.id = p_ticket_id;
  end if;

  insert into public.ticket_events (ticket_id, event, old_status, new_status, actor_id, note)
  values (
    p_ticket_id, p_event,
    case when p_new_status is not null then current.status end,
    p_new_status, p_actor_id, p_note
  );
  return true;
end
$$;

-- A fridge with an open ticket cannot be archived. Moving it is allowed: the ticket keeps
-- the store it was opened in. Security definer: the rule must see every ticket.
create function public.guard_equipment_open_ticket() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.tickets t
    where t.equipment_id = new.id
      and t.status not in ('closed', 'cancelled')
      and t.deleted_at is null
  ) then
    raise restrict_violation using message = 'the equipment has an open ticket';
  end if;
  return new;
end
$$;

create trigger guard_equipment_open_ticket before update on public.equipment
  for each row when (old.deleted_at is null and new.deleted_at is not null)
  execute function public.guard_equipment_open_ticket();
```

## `supabase/migrations/20261204000007_ticket_history.sql`

```sql
-- Which technician an assignment was for: after a change the ticket keeps only the last one.
alter table public.ticket_events add column technician_id uuid references public.profiles;

create or replace function public.change_ticket(
  p_ticket_id uuid,
  p_actor_id uuid,
  p_event text,
  p_expected_status public.ticket_status,
  p_expected_technician uuid default null,
  p_new_status public.ticket_status default null,
  p_technician_id uuid default null,
  p_work_done text default null,
  p_note text default null
) returns boolean
language plpgsql set search_path = '' as $$
declare
  current record;
begin
  select t.status, t.technician_id into current
    from public.tickets t
    where t.id = p_ticket_id and t.deleted_at is null
    for update;
  if not found
    or current.status <> p_expected_status
    or current.technician_id is distinct from p_expected_technician then
    return false;
  end if;

  if p_technician_id is not null and not exists (
    select 1 from public.assignable_technicians() a where a.id = p_technician_id
  ) then
    raise check_violation using message = 'not an assignable technician';
  end if;

  if p_new_status is not null then
    update public.tickets t set
      status = p_new_status,
      technician_id = coalesce(p_technician_id, t.technician_id),
      work_done = coalesce(p_work_done, t.work_done),
      accepted_at = case when p_new_status = 'accepted' then pg_catalog.now() else t.accepted_at end,
      assigned_at = case when p_new_status = 'assigned' then pg_catalog.now() else t.assigned_at end,
      completed_at = case when p_new_status = 'awaiting_confirmation'
        then pg_catalog.now() else t.completed_at end,
      closed_at = case when p_new_status = 'closed' then pg_catalog.now() else t.closed_at end,
      cancelled_at = case when p_new_status = 'cancelled'
        then pg_catalog.now() else t.cancelled_at end
    where t.id = p_ticket_id;
  end if;

  insert into public.ticket_events (
    ticket_id, event, old_status, new_status, actor_id, technician_id, note
  ) values (
    p_ticket_id, p_event,
    case when p_new_status is not null then current.status end,
    p_new_status, p_actor_id, p_technician_id, p_note
  );
  return true;
end
$$;

-- As before, and hits older than a day go whatever their key: an address that never comes
-- back would otherwise stay forever. No window may be longer than that.
create or replace function public.take_rate_limit(limit_key text, max_hits int, window_seconds int)
returns boolean
language plpgsql set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(limit_key, 0));
  delete from public.rate_limits r
    where r.created_at < pg_catalog.now() - interval '1 day'
      or (r.key = limit_key
        and r.created_at < pg_catalog.now() - pg_catalog.make_interval(secs => window_seconds));
  if (select pg_catalog.count(*) from public.rate_limits r where r.key = limit_key) >= max_hits then
    return false;
  end if;
  insert into public.rate_limits (key) values (limit_key);
  return true;
end
$$;
```

## `supabase/seed.sql`

```sql
-- LOCAL DEVELOPMENT ONLY. Loaded by `pnpm db:reset`; never run against production.
-- Every account below has the password: qrservis-local-123
--
--   superadmin@example.test   super_admin
--   admin@example.test        admin
--   dispatcher@example.test   dispatcher
--   +994500000001             technician 1
--   +994500000002             technician 2
--   inactive@example.test     dispatcher, deactivated

-- Auth users. GoTrue cannot read NULL in the token columns, hence the empty strings.
with account (id, email) as (values
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'superadmin@example.test'),
  ('a0000000-0000-4000-8000-000000000002', 'admin@example.test'),
  ('a0000000-0000-4000-8000-000000000003', 'dispatcher@example.test'),
  ('a0000000-0000-4000-8000-000000000004', '994500000001@phone.qrservis.local'),
  ('a0000000-0000-4000-8000-000000000005', '994500000002@phone.qrservis.local'),
  ('a0000000-0000-4000-8000-000000000006', 'inactive@example.test')
), new_user as (
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token
  )
  select
    '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email,
    extensions.crypt('qrservis-local-123', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(),
    '', '', '', '', '', '', '', ''
  from account
  returning id, email
)
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select
  id::text, id,
  jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true, 'phone_verified', false),
  'email', now(), now()
from new_user;

insert into public.profiles (id, full_name, phone, role_id, is_active)
select v.id::uuid, v.full_name, v.phone, r.id, v.is_active
from (values
  ('a0000000-0000-4000-8000-000000000001', 'Super Admin', null, 'super_admin', true),
  ('a0000000-0000-4000-8000-000000000002', 'Aynur Admin', null, 'admin', true),
  ('a0000000-0000-4000-8000-000000000003', 'Dilarə Dispetçer', null, 'dispatcher', true),
  ('a0000000-0000-4000-8000-000000000004', 'Tural Texnik', '+994500000001', 'technician', true),
  ('a0000000-0000-4000-8000-000000000005', 'Rəşad Texnik', '+994500000002', 'technician', true),
  ('a0000000-0000-4000-8000-000000000006', 'Deaktiv Dispetçer', null, 'dispatcher', false)
) as v (id, full_name, phone, role_key, is_active)
join public.roles r on r.key = v.role_key;

insert into public.customers (id, name, address, phone, lat, lng) values
  ('c0000000-0000-4000-8000-000000000001', 'Nərimanov Market', 'Bakı, Təbriz küç. 15', '+994125550001', 40.4093, 49.8671),
  ('c0000000-0000-4000-8000-000000000002', 'Yasamal Mini Market', 'Bakı, Şərifzadə küç. 42', '+994125550002', 40.3890, 49.8090),
  ('c0000000-0000-4000-8000-000000000003', 'Sumqayıt Ərzaq', 'Sumqayıt, Sülh küç. 7', '+994185550003', null, null);

-- code (AZ-000001 ... AZ-000005) and qr_token come from the column defaults.
insert into public.equipment (id, model, serial_number, customer_id, owner_company_id)
select v.id::uuid, v.model, v.serial_number, v.customer_id::uuid, o.id
from (values
  (1, 'e0000000-0000-4000-8000-000000000001', 'Frigorex FV 400', 'FX-1001', 'c0000000-0000-4000-8000-000000000001'),
  (2, 'e0000000-0000-4000-8000-000000000002', 'Frigorex FV 650', 'FX-1002', 'c0000000-0000-4000-8000-000000000001'),
  (3, 'e0000000-0000-4000-8000-000000000003', 'Ugur USS 374', 'UG-2001', 'c0000000-0000-4000-8000-000000000002'),
  (4, 'e0000000-0000-4000-8000-000000000004', 'Ugur USS 440', 'UG-2002', 'c0000000-0000-4000-8000-000000000002'),
  (5, 'e0000000-0000-4000-8000-000000000005', 'Klimasan D 372', 'KL-3001', 'c0000000-0000-4000-8000-000000000003')
) as v (position, id, model, serial_number, customer_id)
cross join public.owner_companies o
order by v.position;

-- Oldest first, so ticket numbers follow time (1001 ... 1003).
--   id ..03 closed (tech 1), ..04 in_repair (tech 2), ..06 accepted (unassigned)
-- The Frigorex fridges have no tickets, so a request can be sent for them right away.
insert into public.tickets (
  id, equipment_id, customer_id, fault_type, description, contact_phone, status,
  technician_id, work_done, created_at, accepted_at, assigned_at, completed_at,
  closed_at, cancelled_at, updated_at
) values
  ('b0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000005',
   'c0000000-0000-4000-8000-000000000003', 'door', 'Qapı tam bağlanmır', '+994501110003', 'closed',
   'a0000000-0000-4000-8000-000000000004', 'Qapı rezini dəyişdirildi',
   now() - interval '5 days', now() - interval '5 days' + interval '10 minutes',
   now() - interval '5 days' + interval '25 minutes', now() - interval '5 days' + interval '1 day',
   now() - interval '5 days' + interval '26 hours', null, now() - interval '5 days' + interval '26 hours'),
  ('b0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000003',
   'c0000000-0000-4000-8000-000000000002', 'compressor', 'Kompressor işə düşmür', '+994501110002', 'in_repair',
   'a0000000-0000-4000-8000-000000000005', null,
   now() - interval '1 day', now() - interval '23 hours', now() - interval '22 hours', null,
   null, null, now() - interval '2 hours'),
  ('b0000000-0000-4000-8000-000000000006', 'e0000000-0000-4000-8000-000000000004',
   'c0000000-0000-4000-8000-000000000002', 'lighting', 'İşıq yanmır', '+994501110002', 'accepted',
   null, null,
   now() - interval '2 hours', now() - interval '1 hour', null, null,
   null, null, now() - interval '1 hour');

-- History derived from the ticket timestamps. Actor is null for the public request.
insert into public.ticket_events (
  ticket_id, event, old_status, new_status, actor_id, technician_id, note, created_at
)
select t.id, e.event, e.old_status::public.ticket_status, e.new_status::public.ticket_status,
  e.actor_id, case when e.event = 'ticket.assigned' then t.technician_id end, e.note, e.at
from public.tickets t
cross join lateral (
  select 'a0000000-0000-4000-8000-000000000003'::uuid as dispatcher
) d
cross join lateral (values
  ('ticket.created', null, 'new', null::uuid, null::text, t.created_at),
  ('ticket.status_changed', 'new', 'accepted', d.dispatcher, null, t.accepted_at),
  ('ticket.assigned', 'accepted', 'assigned', d.dispatcher, null, t.assigned_at),
  ('ticket.status_changed', 'assigned', 'on_the_way', t.technician_id, null,
    case when t.status in ('in_repair', 'closed') then t.assigned_at + interval '20 minutes' end),
  ('ticket.status_changed', 'on_the_way', 'in_repair', t.technician_id, null,
    case when t.status in ('in_repair', 'closed') then t.assigned_at + interval '50 minutes' end),
  ('ticket.status_changed', 'in_repair', 'awaiting_confirmation', t.technician_id, null, t.completed_at),
  ('ticket.closed', 'awaiting_confirmation', 'closed', d.dispatcher, null, t.closed_at),
  ('ticket.status_changed', 'new', 'cancelled', d.dispatcher, 'Təkrar müraciət', t.cancelled_at)
) as e (event, old_status, new_status, actor_id, note, at)
where e.at is not null;

-- Database rows only: there are no files behind these paths yet.
insert into public.attachments (ticket_id, path, kind) values
  ('b0000000-0000-4000-8000-000000000004', 'tickets/b0000000-0000-4000-8000-000000000004/video-1.mp4', 'video');
```

## `tests/rbac/env.ts`

```ts
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const LOCAL_HOSTS = ["127.0.0.1", "localhost"];

/** These tests write with service_role, so anything but a local Supabase is refused. */
export function assertLocalUrl(url: string): string {
  const { hostname } = new URL(url);
  if (!LOCAL_HOSTS.includes(hostname)) {
    throw new Error(`RBAC tests run only against a local Supabase, not "${hostname}".`);
  }
  return url;
}

export function loadEnv() {
  const file = parseEnv(readFileSync(new URL("../../.env.local", import.meta.url), "utf8"));
  const required = (name: string) => {
    const value = file[name];
    if (!value) throw new Error(`Missing ${name} in .env.local`);
    return value;
  };
  return {
    url: assertLocalUrl(required("NEXT_PUBLIC_SUPABASE_URL")),
    publishableKey: required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    serviceRoleKey: required("SUPABASE_SERVICE_ROLE_KEY"),
  };
}
```

## `tests/rbac/fixtures.ts`

```ts
// Everything the suite creates is marked, so that cleanup() also removes the leftovers of an
// aborted run and never touches seeded or other people's rows.
import { randomBytes, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect } from "vitest";
import { ROLE_KEYS, type RoleKey } from "@/lib/rbac/permissions";
import { loadEnv } from "./env";

/** Prefix of names, paths and outbox events. */
export const MARK = "rbac-suite";
export const EMAIL_DOMAIN = "rbac-suite.test";
export const TEST_ROLE = "rbac_suite_role";
export const TEST_PERMISSION = "rbac_suite.target";

/** One signed-in user per role, a second technician and an Auth user without a profile. */
const PERSONAS = {
  super_admin: "super_admin",
  admin: "admin",
  dispatcher: "dispatcher",
  technician: "technician",
  otherTechnician: "technician",
  orphan: null,
} as const satisfies Record<string, RoleKey | null>;
export type Persona = keyof typeof PERSONAS;

/** A user_permissions row per role that changes nothing (the role lacks the permission). */
export const NOOP_OVERRIDE: Record<RoleKey, string> = {
  super_admin: "tickets.work",
  admin: "tickets.work",
  dispatcher: "tickets.work",
  technician: "reports.view",
};

export interface World {
  /** service_role: fixtures, positive controls and checking what really happened. */
  admin: SupabaseClient;
  anon: SupabaseClient;
  user: Record<Persona, { id: string; client: SupabaseClient }>;
  roleId: Record<RoleKey | "test", string>;
  company: string;
  customer: { a: string; b: string; c: string };
  /** "free" has no ticket. */
  equipment: { a: string; b: string; c: string; free: string };
  /** a: technician, b: otherTechnician. */
  ticket: { a: string; b: string; unassigned: string };
}

/** The data of a supabase-js response; throws instead of letting an error pass silently. */
export function must<R extends { data: unknown; error: { message: string } | null }>(
  result: R,
): R["data"] {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

/** Refused by a missing grant, an RLS check or guard_archive (SQLSTATE insufficient_privilege). */
export function expectDenied(result: { error: { code?: string; message: string } | null }) {
  expect(result.error?.code, result.error?.message ?? "the request was accepted").toBe("42501");
}

/** Sorted distinct values of one column of a successful select. */
export function column(
  result: { data: unknown; error: { message: string } | null },
  name: string,
): string[] {
  const rows = must(result) as Record<string, string>[];
  return [...new Set(rows.map((row) => row[name]))].sort();
}

function client(key: "publishableKey" | "serviceRoleKey") {
  const env = loadEnv();
  return createClient(env.url, env[key], {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function cleanup(admin: SupabaseClient) {
  const userIds: string[] = [];
  for (let page = 1; ; page++) {
    const { users } = must(await admin.auth.admin.listUsers({ page, perPage: 200 }));
    userIds.push(...users.filter((u) => u.email?.endsWith(`@${EMAIL_DOMAIN}`)).map((u) => u.id));
    if (users.length < 200) break;
  }

  const ids = async (table: string, filterColumn: string, values: string[]) =>
    values.length
      ? column(await admin.from(table).select("id").in(filterColumn, values), "id")
      : [];
  const marked = async (table: string) =>
    column(await admin.from(table).select("id").like("name", `${MARK}%`), "id");
  const remove = async (table: string, filterColumn: string, values: string[]) => {
    if (values.length) must(await admin.from(table).delete().in(filterColumn, values));
  };

  const companies = await marked("owner_companies");
  const customers = await marked("customers");
  const equipment = [
    ...(await ids("equipment", "customer_id", customers)),
    ...(await ids("equipment", "owner_company_id", companies)),
  ];
  const tickets = await ids("tickets", "equipment_id", equipment);

  await remove("attachments", "ticket_id", tickets);
  await remove("ticket_events", "ticket_id", tickets);
  must(await admin.from("outbox").delete().like("event", `${MARK}%`));
  await remove("tickets", "id", tickets);
  await remove("equipment", "id", equipment);
  await remove("customers", "id", customers);
  await remove("owner_companies", "id", companies);
  // Profiles and user_permissions go with the Auth user.
  for (const id of userIds) must(await admin.auth.admin.deleteUser(id));
  must(await admin.from("roles").delete().like("key", "rbac\\_suite%"));
  must(await admin.from("permissions").delete().like("key", "rbac\\_suite%"));
}

export async function createWorld(): Promise<World> {
  const admin = client("serviceRoleKey");
  // Leftovers of an aborted run.
  await cleanup(admin);
  try {
    return await build(admin);
  } catch (error) {
    await cleanup(admin);
    throw error;
  }
}

async function build(admin: SupabaseClient): Promise<World> {
  const insert = async (table: string, rows: object | object[]) => {
    must(await admin.from(table).insert(rows));
  };

  await insert("roles", { key: TEST_ROLE, name: `${MARK}: role` });
  await insert("permissions", { key: TEST_PERMISSION });
  const roles = must(await admin.from("roles").select("id, key")) as { id: string; key: string }[];
  const idOfRole = (key: string) => {
    const role = roles.find((r) => r.key === key);
    if (!role) throw new Error(`Role not found: ${key}`);
    return role.id;
  };
  const roleId = {
    ...(Object.fromEntries(ROLE_KEYS.map((k) => [k, idOfRole(k)])) as Record<RoleKey, string>),
    test: idOfRole(TEST_ROLE),
  };
  await insert("role_permissions", { role_id: roleId.test, permission_key: TEST_PERMISSION });

  // Password sign-ins are rate limited: each user signs in exactly once per run.
  const user = {} as World["user"];
  for (const [persona, role] of Object.entries(PERSONAS) as [Persona, RoleKey | null][]) {
    const email = `${persona.toLowerCase()}-${randomBytes(4).toString("hex")}@${EMAIL_DOMAIN}`;
    const password = randomBytes(24).toString("base64url");
    const created = must(
      await admin.auth.admin.createUser({ email, password, email_confirm: true }),
    );
    const id = created.user!.id;
    if (role) {
      await insert("profiles", { id, full_name: `${MARK}: ${persona}`, role_id: roleId[role] });
    }
    const session = client("publishableKey");
    const { error } = await session.auth.signInWithPassword({ email, password });
    if (error) {
      const hint = error.status === 429 ? " (Auth rate limit: wait 5 minutes)" : "";
      throw new Error(`Sign-in failed for ${persona}: ${error.message}${hint}`);
    }
    user[persona] = { id, client: session };
  }

  await insert(
    "user_permissions",
    ROLE_KEYS.map((role) => ({
      user_id: user[role].id,
      permission_key: NOOP_OVERRIDE[role],
      granted: false,
    })),
  );

  const company = randomUUID();
  const customer = { a: randomUUID(), b: randomUUID(), c: randomUUID() };
  const equipment = { a: randomUUID(), b: randomUUID(), c: randomUUID(), free: randomUUID() };
  const ticket = { a: randomUUID(), b: randomUUID(), unassigned: randomUUID() };

  await insert("owner_companies", { id: company, name: `${MARK}: company` });
  await insert(
    "customers",
    Object.entries(customer).map(([key, id]) => ({
      id,
      name: `${MARK}: customer ${key}`,
      address: "address",
    })),
  );
  const equipmentRow = (key: keyof typeof equipment, customerKey: keyof typeof customer) => ({
    id: equipment[key],
    // An explicit code leaves the AZ- sequence alone.
    code: `RBAC-${randomBytes(6).toString("hex")}`,
    model: "model",
    customer_id: customer[customerKey],
    owner_company_id: company,
  });
  await insert("equipment", [
    equipmentRow("a", "a"),
    equipmentRow("b", "b"),
    equipmentRow("c", "c"),
    equipmentRow("free", "c"),
  ]);
  const ticketRow = (key: "a" | "b" | "c", id: string, status: string, technician?: string) => ({
    id,
    equipment_id: equipment[key],
    customer_id: customer[key],
    fault_type: "other",
    contact_phone: "+994500000000",
    status,
    technician_id: technician ?? null,
  });
  await insert("tickets", [
    ticketRow("a", ticket.a, "assigned", user.technician.id),
    ticketRow("b", ticket.b, "in_repair", user.otherTechnician.id),
    ticketRow("c", ticket.unassigned, "new"),
  ]);
  await insert(
    "ticket_events",
    Object.values(ticket).map((ticket_id) => ({ ticket_id, event: `${MARK}.created` })),
  );
  await insert(
    "attachments",
    Object.values(ticket).map((ticket_id) => ({
      ticket_id,
      path: `${MARK}/${ticket_id}.jpg`,
      kind: "photo",
    })),
  );
  await insert("outbox", { event: `${MARK}.fixture`, channel: "telegram", payload: {} });

  return {
    admin,
    anon: client("publishableKey"),
    user,
    roleId,
    company,
    customer,
    equipment,
    ticket,
  };
}

/** Runs fn with user_permissions rows for a fixture user, then removes them. */
export async function withOverrides(
  world: World,
  persona: Persona,
  overrides: Record<string, boolean>,
  fn: () => Promise<void>,
) {
  const user_id = world.user[persona].id;
  const keys = Object.keys(overrides);
  const clear = async () =>
    must(
      await world.admin
        .from("user_permissions")
        .delete()
        .eq("user_id", user_id)
        .in("permission_key", keys),
    );
  const noop = NOOP_OVERRIDE[persona as RoleKey];
  await clear();
  try {
    must(
      await world.admin
        .from("user_permissions")
        .insert(keys.map((k) => ({ user_id, permission_key: k, granted: overrides[k] }))),
    );
    await fn();
  } finally {
    await clear();
    // Put the fixture's no-op row back if this call replaced it.
    if (noop && keys.includes(noop)) {
      must(
        await world.admin
          .from("user_permissions")
          .insert({ user_id, permission_key: noop, granted: false }),
      );
    }
  }
}
```

## `tests/rbac/rbac.test.ts`

```ts
// Permission and RLS tests through the real API against the local Supabase.
// One test file on purpose: each user signs in once per run (Auth rate limits password
// sign-ins). The tests themselves are in ./suites.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { assertLocalUrl } from "./env";
import { cleanup, createWorld, type World } from "./fixtures";
import { accessTests } from "./suites/access";
import { functionTests } from "./suites/functions";
import { managementTests } from "./suites/management";
import { readTests } from "./suites/reads";
import { openTicketTests } from "./suites/tickets";
import { workflowTests } from "./suites/workflow";
import { writeTests } from "./suites/writes";

describe("local-only guard", () => {
  test.each(["http://127.0.0.1:54321", "http://localhost:54321"])("accepts %s", (url) => {
    expect(assertLocalUrl(url)).toBe(url);
  });

  test.each([
    "https://abcdefgh.supabase.co",
    "http://127.0.0.1.example.com",
    "http://localhost@example.com",
  ])("refuses %s", (url) => {
    expect(() => assertLocalUrl(url)).toThrow("local");
  });
});

describe("rbac", () => {
  let world: World | undefined;
  const get = () => world!;

  beforeAll(async () => {
    world = await createWorld();
  }, 60_000);

  afterAll(async () => {
    // createWorld cleans up after itself when it fails.
    if (world) await cleanup(world.admin);
  }, 60_000);

  functionTests(get);
  readTests(get);
  writeTests(get);
  accessTests(get);
  openTicketTests(get);
  workflowTests(get);
  managementTests(get);
});
```

## `tests/rbac/suites/access.ts`

```ts
// Losing access with an already issued session, and user_permissions overrides.
import { describe, expect, test } from "vitest";
import { PERMISSIONS, ROLE_KEYS, ROLE_PERMISSIONS, type RoleKey } from "@/lib/rbac/permissions";
import { column, expectDenied, MARK, must, withOverrides, type World } from "../fixtures";
import { READABLE_TABLES } from "./reads";

const BLOCKS = {
  deactivated: { blocked: { is_active: false }, restored: { is_active: true } },
  archived: { blocked: { deleted_at: new Date().toISOString() }, restored: { deleted_at: null } },
};

const myPermissions = async (w: World, role: RoleKey) =>
  (must(await w.user[role].client.rpc("my_permissions")) as string[]).sort();

const has = async (w: World, role: RoleKey, perm: string) =>
  must(await w.user[role].client.rpc("has_permission", { perm }));

const canManage = async (w: World, role: RoleKey, target: RoleKey) =>
  must(
    await w.user[role].client.rpc("can_manage_role", { target_role_id: w.roleId[target] }),
  );

/** Which of the fixture rows (by column) the user sees. */
const sees = async (w: World, role: RoleKey, table: string) => {
  const spec = READABLE_TABLES[table];
  return column(
    await w.user[role].client
      .from(table)
      .select(spec.column)
      .in(spec.column, spec.fixtures(w)),
    spec.column,
  );
};

export function accessTests(world: () => World) {
  describe.each(Object.entries(BLOCKS))("%s user, session issued before", (_name, block) => {
    test.each(ROLE_KEYS)("%s loses all access at once", async (role) => {
      const w = world();
      const { id, client: db } = w.user[role];
      const setProfile = async (patch: object) =>
        must(await w.admin.from("profiles").update(patch).eq("id", id));
      // Positive control, before.
      expect(await myPermissions(w, role)).toEqual([...ROLE_PERMISSIONS[role]].sort());
      expect(must(await db.from("tickets").select("id").eq("id", w.ticket.a))).toHaveLength(1);

      try {
        await setProfile(block.blocked);

        expect(await myPermissions(w, role)).toEqual([]);
        expect(await has(w, role, ROLE_PERMISSIONS[role][0])).toBe(false);
        expect(await canManage(w, role, "technician")).toBe(false);
        expect(must(await db.rpc("is_active_user"))).toBe(false);

        for (const table of Object.keys(READABLE_TABLES)) {
          // Only the own profile row stays, so the app can notice.
          const expected = table === "profiles" ? [expect.objectContaining({ id })] : [];
          expect(must(await db.from(table).select("*")), table).toEqual(expected);
        }
        expectDenied(await db.from("outbox").select("id"));

        const name = `${MARK}: by blocked ${role}`;
        expectDenied(await db.from("customers").insert({ name, address: "address" }));
        const edit = (table: string, rowId: string, patch: object) =>
          db.from(table).update(patch).eq("id", rowId).select("id");
        expect(must(await edit("customers", w.customer.a, { address: "changed" }))).toEqual([]);
        expect(must(await edit("equipment", w.equipment.a, { model: "changed" }))).toEqual([]);
        // Cannot undo it.
        expectDenied(await db.from("profiles").update(block.restored).eq("id", id));

        expect(must(await w.admin.from("customers").select("id").eq("name", name))).toEqual([]);
        expect(
          must(await w.admin.from("customers").select("address").eq("id", w.customer.a).single()),
        ).toEqual({ address: "address" });
        expect(
          must(await w.admin.from("equipment").select("model").eq("id", w.equipment.a).single()),
        ).toEqual({ model: "model" });
        expect(
          must(
            await w.admin.from("profiles").select("is_active, deleted_at").eq("id", id).single(),
          ),
        ).not.toEqual({ is_active: true, deleted_at: null });
      } finally {
        await setProfile(block.restored);
      }
      expect(await myPermissions(w, role)).toEqual([...ROLE_PERMISSIONS[role]].sort());
    });
  });

  describe("user_permissions overrides", () => {
    test("a grant takes effect and disappears with the row", async () => {
      const w = world();
      const all = Object.values(w.customer).sort();
      expect(await has(w, "technician", "customers.view")).toBe(false);
      await withOverrides(w, "technician", { "customers.view": true }, async () => {
        expect(await has(w, "technician", "customers.view")).toBe(true);
        expect(await myPermissions(w, "technician")).toEqual(["customers.view", "tickets.work"]);
        expect(await sees(w, "technician", "customers")).toEqual(all);
      });
      expect(await has(w, "technician", "customers.view")).toBe(false);
      expect(await sees(w, "technician", "customers")).toEqual([w.customer.a]);
    });

    test("a technician cannot be granted a view of other people's tickets", async () => {
      const w = world();
      const overrides = { "tickets.view": true, "tickets.assign": true };
      await withOverrides(w, "technician", overrides, async () => {
        expect(await myPermissions(w, "technician")).toEqual(["tickets.work"]);
        expect(await sees(w, "technician", "tickets")).toHaveLength(1);
        expect(await sees(w, "technician", "profiles")).toEqual([w.user.technician.id]);
      });
    });

    test("revoking tickets.view hides tickets and everything under them", async () => {
      const w = world();
      const tables = ["tickets", "ticket_events", "attachments"];
      await withOverrides(w, "dispatcher", { "tickets.view": false }, async () => {
        expect(await has(w, "dispatcher", "tickets.view")).toBe(false);
        for (const table of tables) expect(await sees(w, "dispatcher", table), table).toEqual([]);
        expect(await sees(w, "dispatcher", "profiles")).toEqual([w.user.dispatcher.id]);
        // Other permissions are untouched.
        expect(await sees(w, "dispatcher", "customers")).toHaveLength(3);
      });
      for (const table of tables) expect(await sees(w, "dispatcher", table)).toHaveLength(3);
    });

    test("revoking tickets.work takes the technician's own tickets away", async () => {
      const w = world();
      const tables = ["tickets", "ticket_events", "attachments", "customers", "equipment"];
      await withOverrides(w, "technician", { "tickets.work": false }, async () => {
        expect(await myPermissions(w, "technician")).toEqual([]);
        for (const table of tables) expect(await sees(w, "technician", table), table).toEqual([]);
      });
      for (const table of tables) expect(await sees(w, "technician", table)).toHaveLength(1);
    });

    test("revoking from an admin blocks writes and account management", async () => {
      const w = world();
      const overrides = { "users.create": false, "users.edit": false, "customers.create": false };
      const name = `${MARK}: by restricted admin`;
      await withOverrides(w, "admin", overrides, async () => {
        expect(await canManage(w, "admin", "technician")).toBe(false);
        expectDenied(
          await w.user.admin.client.from("customers").insert({ name, address: "address" }),
        );
      });
      expect(await canManage(w, "admin", "technician")).toBe(true);
      expect(must(await w.admin.from("customers").select("id").eq("name", name))).toEqual([]);
    });

    test("users.create given to a dispatcher manages non-admin roles only", async () => {
      const w = world();
      await withOverrides(w, "dispatcher", { "users.create": true }, async () => {
        expect(await canManage(w, "dispatcher", "technician")).toBe(true);
        expect(await canManage(w, "dispatcher", "dispatcher")).toBe(true);
        expect(await canManage(w, "dispatcher", "admin")).toBe(false);
        expect(await canManage(w, "dispatcher", "super_admin")).toBe(false);
      });
      expect(await canManage(w, "dispatcher", "technician")).toBe(false);
    });

    test("users.manage_admins given to an admin never reaches super_admin", async () => {
      const w = world();
      await withOverrides(w, "admin", { "users.manage_admins": true }, async () => {
        expect(await canManage(w, "admin", "admin")).toBe(true);
        expect(await canManage(w, "admin", "super_admin")).toBe(false);
      });
      expect(await canManage(w, "admin", "admin")).toBe(false);
    });

    test("overrides are ignored for super_admin", async () => {
      const w = world();
      const overrides = Object.fromEntries(
        PERMISSIONS.map((p) => [p, p === "tickets.work"]),
      ) as Record<string, boolean>;
      await withOverrides(w, "super_admin", overrides, async () => {
        expect(await myPermissions(w, "super_admin")).toEqual(
          [...ROLE_PERMISSIONS.super_admin].sort(),
        );
        expect(await has(w, "super_admin", "tickets.work")).toBe(false);
        expect(await has(w, "super_admin", "users.manage_admins")).toBe(true);
        expect(await canManage(w, "super_admin", "admin")).toBe(true);
        expect(await sees(w, "super_admin", "tickets")).toHaveLength(3);
      });
    });
  });
}
```

## `tests/rbac/suites/functions.ts`

```ts
// my_permissions, has_permission, is_active_user and can_manage_role, per role.
import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import { PERMISSIONS, ROLE_KEYS, ROLE_PERMISSIONS, type RoleKey } from "@/lib/rbac/permissions";
import { column, must, type World } from "../fixtures";

const sorted = (values: readonly string[]) => [...values].sort();

/** Which roles each actor may give to (or manage on) an account. */
const MANAGEABLE: Record<RoleKey, readonly RoleKey[]> = {
  super_admin: ["admin", "dispatcher", "technician"],
  admin: ["dispatcher", "technician"],
  dispatcher: [],
  technician: [],
};

export function functionTests(world: () => World) {
  describe("reference data", () => {
    test("the permissions table equals PERMISSIONS", async () => {
      const result = await world()
        .admin.from("permissions")
        .select("key")
        .not("key", "like", "rbac\\_suite%");
      expect(column(result, "key")).toEqual(sorted(PERMISSIONS));
    });

    test.each(ROLE_KEYS)("role_permissions of %s equals ROLE_PERMISSIONS", async (role) => {
      const result = await world()
        .admin.from("role_permissions")
        .select("permission_key")
        .eq("role_id", world().roleId[role]);
      expect(column(result, "permission_key")).toEqual(sorted(ROLE_PERMISSIONS[role]));
    });
  });

  describe.each(ROLE_KEYS)("permission functions as %s", (role) => {
    const db = () => world().user[role].client;

    test("my_permissions equals ROLE_PERMISSIONS exactly", async () => {
      const mine = must(await db().rpc("my_permissions")) as string[];
      expect([...mine].sort()).toEqual(sorted(ROLE_PERMISSIONS[role]));
    });

    test("has_permission agrees for every permission and is false for an unknown one", async () => {
      const perms = [...PERMISSIONS, "tickets.unknown"];
      const answers = await Promise.all(
        perms.map(async (perm) => [perm, must(await db().rpc("has_permission", { perm }))]),
      );
      const allowed: readonly string[] = ROLE_PERMISSIONS[role];
      expect(Object.fromEntries(answers)).toEqual(
        Object.fromEntries(perms.map((p) => [p, allowed.includes(p)])),
      );
    });

    test("is_active_user is true", async () => {
      expect(must(await db().rpc("is_active_user"))).toBe(true);
    });

    test("can_manage_role", async () => {
      const ask = async (target_role_id: string) =>
        must(await db().rpc("can_manage_role", { target_role_id }));
      for (const target of ROLE_KEYS) {
        expect(await ask(world().roleId[target]), `${role} -> ${target}`).toBe(
          MANAGEABLE[role].includes(target),
        );
      }
      expect(await ask(randomUUID()), "unknown role").toBe(false);
    });
  });

  test("an Auth user without a profile has no permissions", async () => {
    const db = world().user.orphan.client;
    expect(must(await db.rpc("my_permissions"))).toEqual([]);
    expect(must(await db.rpc("has_permission", { perm: "tickets.view" }))).toBe(false);
    expect(must(await db.rpc("is_active_user"))).toBe(false);
    expect(
      must(await db.rpc("can_manage_role", { target_role_id: world().roleId.technician })),
    ).toBe(false);
  });
}
```

## `tests/rbac/suites/management.ts`

```ts
// can_manage_user, permissions_of and revoke_sessions (account management).
import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import { ROLE_KEYS, type RoleKey } from "@/lib/rbac/permissions";
import { expectDenied, MARK, must, withOverrides, type Persona, type World } from "../fixtures";

const TARGETS = ["super_admin", "admin", "dispatcher", "technician"] as const satisfies Persona[];

/** Which of TARGETS each actor may change. Nobody changes themselves. */
const MANAGEABLE: Record<RoleKey, readonly Persona[]> = {
  super_admin: ["admin", "dispatcher", "technician"],
  admin: ["dispatcher", "technician"],
  dispatcher: [],
  technician: [],
};

export function managementTests(world: () => World) {
  const ask = async (actor: Persona, target: Persona) =>
    must(
      await world().user[actor].client.rpc("can_manage_user", {
        target_id: world().user[target].id,
      }),
    );

  describe("archive rules", () => {
    const now = () => new Date().toISOString();

    test("a store with equipment cannot be archived, even by service_role", async () => {
      const result = await world()
        .admin.from("customers")
        .update({ deleted_at: now() })
        .eq("id", world().customer.b);
      expect(result.error?.code).toBe("23001");
    });

    test("no equipment can be added or moved to an archived store", async () => {
      const { admin, company, customer, equipment } = world();
      const archived = randomUUID();
      must(
        await admin
          .from("customers")
          .insert({ id: archived, name: `${MARK}: archived`, address: "a", deleted_at: now() }),
      );
      const added = await admin.from("equipment").insert({
        code: `RBAC-${archived}`,
        customer_id: archived,
        owner_company_id: company,
      });
      expect(added.error?.code).toBe("23001");
      const moved = await admin
        .from("equipment")
        .update({ customer_id: archived })
        .eq("id", equipment.free);
      expect(moved.error?.code).toBe("23001");
      const unchanged = must(
        await admin.from("equipment").select("customer_id").eq("id", equipment.free).single(),
      );
      expect(unchanged).toEqual({ customer_id: customer.c });
    });
  });

  describe("account management", () => {
    test.each(ROLE_KEYS)("can_manage_user as %s", async (actor) => {
      for (const target of TARGETS) {
        expect(await ask(actor, target), `${actor} -> ${target}`).toBe(
          MANAGEABLE[actor].includes(target),
        );
      }
    });

    test("an account that was given user management counts as an admin", async () => {
      await withOverrides(world(), "dispatcher", { "users.edit": true }, async () => {
        expect(await ask("admin", "dispatcher")).toBe(false);
        expect(await ask("super_admin", "dispatcher")).toBe(true);
      });
    });

    test("nobody manages an account that can do more than they can", async () => {
      await withOverrides(world(), "admin", { "reports.view": false }, async () => {
        await withOverrides(world(), "dispatcher", { "reports.view": true }, async () => {
          expect(await ask("admin", "dispatcher")).toBe(false);
        });
      });
    });

    test("nobody gives a role that can do more than they can", async () => {
      const canGive = async (role: RoleKey) =>
        must(
          await world().user.admin.client.rpc("can_manage_role", {
            target_role_id: world().roleId[role],
          }),
        );
      await withOverrides(world(), "admin", { "tickets.close": false }, async () => {
        expect(await canGive("dispatcher")).toBe(false);
        // tickets.work does not count: only technicians have it.
        expect(await canGive("technician")).toBe(true);
      });
    });

    test("users.edit taken away means nobody can be managed", async () => {
      await withOverrides(world(), "admin", { "users.edit": false }, async () => {
        expect(await ask("admin", "technician")).toBe(false);
      });
    });

    test.each(ROLE_KEYS)("%s cannot call the server-only functions", async (role) => {
      const db = world().user[role].client;
      const target_id = world().user.technician.id;
      expectDenied(await db.rpc("permissions_of", { target_id }));
      expectDenied(await db.rpc("revoke_sessions", { target_id }));
    });

    // Last: it ends the orphan user's session.
    test("revoke_sessions ends the session and its refresh token", async () => {
      const { id, client } = world().user.orphan;
      const before = await client.auth.getSession();
      const refresh_token = before.data.session!.refresh_token;
      expect((await client.auth.getUser()).error).toBeNull();

      must(await world().admin.rpc("revoke_sessions", { target_id: id }));

      expect((await client.auth.getUser()).error).not.toBeNull();
      expect((await client.auth.refreshSession({ refresh_token })).error).not.toBeNull();
    });
  });
}
```

## `tests/rbac/suites/reads.ts`

```ts
// Which rows each role can and cannot read, for every table.
import { describe, expect, test } from "vitest";
import { PERMISSIONS, ROLE_KEYS, type RoleKey } from "@/lib/rbac/permissions";
import {
  column,
  expectDenied,
  must,
  TEST_PERMISSION,
  TEST_ROLE,
  type Persona,
  type World,
} from "../fixtures";

/**
 * "all": every fixture row is visible (seeded rows and other people's rows may be there too).
 * A list: the whole table, unfiltered, shows exactly these.
 */
type Visible = "all" | string[];

interface TableReads {
  column: string;
  fixtures: (w: World) => string[];
  see: (w: World) => Record<RoleKey, Visible>;
}

const everyone = (): Record<RoleKey, Visible> => ({
  super_admin: "all",
  admin: "all",
  dispatcher: "all",
  technician: "all",
});

const staffAnd = (technician: Visible, dispatcher: Visible = "all"): Record<RoleKey, Visible> => ({
  super_admin: "all",
  admin: "all",
  dispatcher,
  technician,
});

const tickets = (w: World) => Object.values(w.ticket);

export const READABLE_TABLES: Record<string, TableReads> = {
  owner_companies: {
    column: "id",
    fixtures: (w) => [w.company],
    see: () => staffAnd([]),
  },
  roles: {
    column: "key",
    fixtures: () => [...ROLE_KEYS, TEST_ROLE],
    see: everyone,
  },
  permissions: {
    column: "key",
    fixtures: () => [...PERMISSIONS, TEST_PERMISSION],
    see: everyone,
  },
  role_permissions: {
    column: "permission_key",
    fixtures: () => [...PERMISSIONS, TEST_PERMISSION],
    see: everyone,
  },
  user_permissions: {
    column: "user_id",
    fixtures: (w) => ROLE_KEYS.map((r) => w.user[r].id),
    see: (w) => staffAnd([w.user.technician.id], [w.user.dispatcher.id]),
  },
  profiles: {
    column: "id",
    fixtures: (w) => [...ROLE_KEYS.map((r) => w.user[r].id), w.user.otherTechnician.id],
    see: (w) => staffAnd([w.user.technician.id]),
  },
  customers: {
    column: "id",
    fixtures: (w) => Object.values(w.customer),
    see: (w) => staffAnd([w.customer.a]),
  },
  equipment: {
    column: "id",
    fixtures: (w) => Object.values(w.equipment),
    see: (w) => staffAnd([w.equipment.a]),
  },
  tickets: {
    column: "id",
    fixtures: tickets,
    see: (w) => staffAnd([w.ticket.a]),
  },
  ticket_events: {
    column: "ticket_id",
    fixtures: tickets,
    see: (w) => staffAnd([w.ticket.a]),
  },
  attachments: {
    column: "ticket_id",
    fixtures: tickets,
    see: (w) => staffAnd([w.ticket.a]),
  },
};

const TABLE_NAMES = Object.keys(READABLE_TABLES);

/** The ticket-related rows a technician sees, unfiltered. */
async function technicianView(w: World, persona: Persona) {
  const db = w.user[persona].client;
  const read = async (table: string, name: string) =>
    column(await db.from(table).select(name), name);
  return {
    tickets: await read("tickets", "id"),
    ticket_events: await read("ticket_events", "ticket_id"),
    attachments: await read("attachments", "ticket_id"),
    customers: await read("customers", "id"),
    equipment: await read("equipment", "id"),
  };
}

const viewOf = (ticket: string[], customers: string[], equipment: string[]) => ({
  tickets: [...ticket].sort(),
  ticket_events: [...ticket].sort(),
  attachments: [...ticket].sort(),
  customers: [...customers].sort(),
  equipment: [...equipment].sort(),
});

export function readTests(world: () => World) {
  describe.each(ROLE_KEYS)("reads as %s", (role) => {
    test.each(TABLE_NAMES)("%s", async (table) => {
      const w = world();
      const spec = READABLE_TABLES[table];
      const expected = spec.see(w)[role];
      const query = w.user[role].client.from(table).select(spec.column);
      if (expected === "all") {
        const fixtures = spec.fixtures(w);
        const result = await query.in(spec.column, fixtures);
        expect(column(result, spec.column)).toEqual([...fixtures].sort());
      } else {
        expect(column(await query, spec.column)).toEqual([...expected].sort());
      }
    });

    test("outbox is not readable", async () => {
      expectDenied(await world().user[role].client.from("outbox").select("id"));
    });
  });

  describe("technicians and each other's tickets", () => {
    test("the other technician sees exactly their own ticket and what belongs to it", async () => {
      const w = world();
      expect(await technicianView(w, "otherTechnician")).toEqual(
        viewOf([w.ticket.b], [w.customer.b], [w.equipment.b]),
      );
    });

    test("asking for another technician's rows by id returns nothing", async () => {
      const w = world();
      const db = w.user.technician.client;
      const lookups = [
        db.from("tickets").select("id").eq("id", w.ticket.b),
        db.from("ticket_events").select("id").eq("ticket_id", w.ticket.b),
        db.from("attachments").select("id").eq("ticket_id", w.ticket.b),
        db.from("customers").select("id").eq("id", w.customer.b),
        db.from("equipment").select("id").eq("id", w.equipment.b),
        db.from("profiles").select("id").eq("id", w.user.otherTechnician.id),
      ];
      for (const lookup of lookups) expect(must(await lookup)).toEqual([]);
    });

    test("reassigning a ticket moves all access with it at once", async () => {
      const w = world();
      const assign = async (technician_id: string) =>
        must(await w.admin.from("tickets").update({ technician_id }).eq("id", w.ticket.a));
      try {
        await assign(w.user.otherTechnician.id);
        expect(await technicianView(w, "technician")).toEqual(viewOf([], [], []));
        expect(await technicianView(w, "otherTechnician")).toEqual(
          viewOf(
            [w.ticket.a, w.ticket.b],
            [w.customer.a, w.customer.b],
            [w.equipment.a, w.equipment.b],
          ),
        );
      } finally {
        await assign(w.user.technician.id);
      }
      expect(await technicianView(w, "technician")).toEqual(
        viewOf([w.ticket.a], [w.customer.a], [w.equipment.a]),
      );
    });
  });

  describe("an Auth user without a profile", () => {
    test.each(TABLE_NAMES)("reads nothing from %s", async (table) => {
      const { client } = world().user.orphan;
      expect(must(await client.from(table).select("*"))).toEqual([]);
    });
  });

  describe("anon reads nothing", () => {
    test.each([...TABLE_NAMES, "outbox"])("%s", async (table) => {
      const w = world();
      // Positive control: there is something to read.
      expect(must(await w.admin.from(table).select("*").limit(1))).toHaveLength(1);
      const result = await w.anon.from(table).select("*");
      expectDenied(result);
      expect(result.data).toBeNull();
    });

    test.each(["my_permissions", "has_permission", "can_manage_role", "is_active_user"])(
      "anon cannot call %s",
      async (name) => {
        const w = world();
        const args = {
          has_permission: { perm: "tickets.view" },
          can_manage_role: { target_role_id: w.roleId.technician },
        }[name];
        // Positive control: the same call works for a signed-in user.
        must(await w.user.admin.client.rpc(name, args));
        expectDenied(await w.anon.rpc(name, args));
      },
    );
  });
}
```

## `tests/rbac/suites/tickets.ts`

```ts
// One open ticket per fridge. Tickets are written by the server only, hence service_role.
import { afterEach, describe, expect, test } from "vitest";
import { must, type World } from "../fixtures";

const OPEN = [
  "new",
  "accepted",
  "assigned",
  "on_the_way",
  "in_repair",
  "waiting_parts",
  "awaiting_confirmation",
];

export function openTicketTests(world: () => World) {
  describe("one open ticket per equipment", () => {
    const open = (status = "new") =>
      world()
        .admin.from("tickets")
        .insert({
          equipment_id: world().equipment.free,
          customer_id: world().customer.c,
          fault_type: "other",
          contact_phone: "+994500000000",
          status,
        })
        .select("id")
        .single();
    const setStatus = (id: string, status: string) =>
      world().admin.from("tickets").update({ status }).eq("id", id);

    afterEach(async () => {
      must(await world().admin.from("tickets").delete().eq("equipment_id", world().equipment.free));
    });

    test.each(OPEN)("a second ticket is rejected while the first is %s", async (status) => {
      must(await open(status));
      expect((await open()).error?.code).toBe("23505");
    });

    test.each(["closed", "cancelled"])(
      "a new ticket is allowed once the first is %s",
      async (status) => {
        const first = must(await open()) as { id: string };
        expect((await open()).error?.code).toBe("23505");
        must(await setStatus(first.id, status));
        expect((await open()).error).toBeNull();
      },
    );

    test("an archived ticket does not block a new one", async () => {
      const first = must(await open()) as { id: string };
      must(
        await world()
          .admin.from("tickets")
          .update({ deleted_at: new Date().toISOString() })
          .eq("id", first.id),
      );
      expect((await open()).error).toBeNull();
    });

    test("a closed ticket cannot be reopened next to an open one", async () => {
      const first = must(await open("closed")) as { id: string };
      must(await open());
      expect((await setStatus(first.id, "in_repair")).error?.code).toBe("23505");
    });
  });
}
```

## `tests/rbac/suites/workflow.ts`

```ts
// The ticket functions of the database and the code on top of them (lib/tickets), against
// the local Supabase.
import { randomBytes, randomUUID } from "node:crypto";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import type { CurrentUser } from "@/lib/auth/types";
import { azTickets } from "@/lib/i18n/az-tickets";
import { ROLE_PERMISSIONS, type RoleKey } from "@/lib/rbac/permissions";
import { createTicket } from "@/lib/tickets/create";
import { TICKET_BUCKET } from "@/lib/tickets/file-rules";
import { performTicketAction, type ActionData } from "@/lib/tickets/perform";
import type { TicketAction } from "@/lib/tickets/status";
import { loadEnv } from "../env";
import { expectDenied, must, type Persona, type World } from "../fixtures";

export function workflowTests(world: () => World) {
  describe("ticket workflow", () => {
    let token: string;

    beforeAll(async () => {
      const env = loadEnv();
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", env.url);
      vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", env.serviceRoleKey);
      const fridge = must(
        await world()
          .admin.from("equipment")
          .select("qr_token")
          .eq("id", world().equipment.free)
          .single(),
      ) as { qr_token: string };
      token = fridge.qr_token;
    });

    afterEach(async () => {
      const { admin, equipment } = world();
      const tickets = must(
        await admin.from("tickets").select("id").eq("equipment_id", equipment.free),
      ) as { id: string }[];
      const ids = tickets.map((t) => t.id);
      if (!ids.length) return;
      must(await admin.from("attachments").delete().in("ticket_id", ids));
      must(await admin.from("ticket_events").delete().in("ticket_id", ids));
      must(await admin.from("tickets").delete().in("id", ids));
    });

    const person = (persona: Persona & RoleKey): CurrentUser => ({
      id: world().user[persona].id,
      fullName: persona,
      phone: null,
      permissions: new Set(ROLE_PERMISSIONS[persona]),
    });

    const read = async () =>
      must(
        await world()
          .admin.from("tickets")
          .select("*")
          .eq("equipment_id", world().equipment.free)
          .single(),
      ) as Record<string, string | null> & { id: string };

    const open = async () => {
      const result = await createTicket({
        qrToken: token,
        faultType: "door",
        contactPhone: "050 123 45 67",
      });
      expect(result.ok).toBe(true);
      return (await read()).id;
    };

    /** Performs an action on the ticket as it is now. */
    const act = async (who: CurrentUser, action: TicketAction, data?: ActionData) => {
      const row = await read();
      const seen = { status: row.status as never, technicianId: row.technician_id };
      return performTicketAction(who, row.id, action, seen, data);
    };

    const history = async (ticketId: string) =>
      must(
        await world()
          .admin.from("ticket_events")
          .select("event, old_status, new_status, actor_id, note")
          .eq("ticket_id", ticketId)
          .order("created_at"),
      );

    test("creating records the store, the phone, the files and the first event", async () => {
      const result = await createTicket({
        qrToken: token,
        faultType: "not_cooling",
        description: "  warm  ",
        contactPhone: "050 123 45 67",
        files: [
          { type: "image/jpeg", size: 4 },
          { type: "video/mp4", size: 4 },
        ],
      });
      if (!result.ok) throw new Error(result.error);
      const ticket = await read();
      expect(ticket).toMatchObject({
        status: "new",
        customer_id: world().customer.c,
        contact_phone: "+994501234567",
        description: "warm",
        source: "qr",
      });
      expect(Number(ticket.number)).toBe(result.number);
      expect(await history(ticket.id)).toEqual([
        {
          event: "ticket.created",
          old_status: null,
          new_status: "new",
          actor_id: null,
          note: null,
        },
      ]);

      // The signed addresses really accept the files, without a session, into a private bucket.
      expect(result.uploads.map((u) => u.path)).toEqual([
        `tickets/${ticket.id}/1.jpg`,
        `tickets/${ticket.id}/2.mp4`,
      ]);
      const [photo] = result.uploads;
      const uploaded = await world()
        .anon.storage.from(TICKET_BUCKET)
        .uploadToSignedUrl(photo.path, photo.token, new Blob(["jpeg"], { type: "image/jpeg" }), {
          contentType: "image/jpeg",
        });
      expect(uploaded.error).toBeNull();
      try {
        for (const client of [world().anon, world().user.dispatcher.client]) {
          expect((await client.storage.from(TICKET_BUCKET).download(photo.path)).error).not.toBeNull();
        }
      } finally {
        await world().admin.storage.from(TICKET_BUCKET).remove([photo.path]);
      }
    });

    test("a second open ticket for the fridge is refused", async () => {
      await open();
      const second = await createTicket({
        qrToken: token,
        faultType: "other",
        contactPhone: "+994501234567",
      });
      expect(second).toEqual({ ok: false, error: "already_open" });
    });

    test.each([
      ["an unknown fridge", { qrToken: "0".repeat(32) }, "not_found"],
      ["an unknown fault", { faultType: "fire" }, "fault_type"],
      ["a wrong phone", { contactPhone: "12" }, "phone"],
      ["a long description", { description: "a".repeat(2001) }, "description"],
      ["a wrong file type", { files: [{ type: "text/html", size: 4 }] }, "files"],
      ["too big a photo", { files: [{ type: "image/jpeg", size: 11 * 1024 * 1024 }] }, "files"],
      ["too many files", { files: Array(6).fill({ type: "image/jpeg", size: 4 }) }, "files"],
    ])("creating refuses %s", async (_name, change, error) => {
      const result = await createTicket({
        qrToken: token,
        faultType: "other",
        contactPhone: "+994501234567",
        ...change,
      });
      expect(result).toEqual({ ok: false, error });
    });

    test("the whole cycle, with its history", async () => {
      const id = await open();
      const dispatcher = person("dispatcher");
      const technician = person("technician");

      expect(await act(dispatcher, "accept")).toHaveProperty("ok");
      expect(await act(dispatcher, "assign", { technicianId: technician.id })).toHaveProperty("ok");
      expect(await act(technician, "depart")).toHaveProperty("ok");
      expect(await act(technician, "start_repair")).toHaveProperty("ok");
      expect(await act(technician, "wait_parts", { text: "seal" })).toHaveProperty("ok");
      expect(await act(technician, "resume")).toHaveProperty("ok");
      expect(await act(technician, "finish", { text: " " })).toEqual({
        error: azTickets.errors.required.work_done,
      });
      expect(await act(technician, "finish", { text: "new seal" })).toHaveProperty("ok");
      expect(await act(dispatcher, "close")).toHaveProperty("ok");

      const ticket = await read();
      expect(ticket).toMatchObject({
        status: "closed",
        technician_id: technician.id,
        work_done: "new seal",
      });
      for (const stamp of ["accepted_at", "assigned_at", "completed_at", "closed_at"]) {
        expect(ticket[stamp], stamp).not.toBeNull();
      }
      const events = (await history(id)) as { new_status: string; note: string | null }[];
      expect(events.map((e) => e.new_status)).toEqual([
        "new",
        "accepted",
        "assigned",
        "on_the_way",
        "in_repair",
        "waiting_parts",
        "in_repair",
        "awaiting_confirmation",
        "closed",
      ]);
      expect(events[5].note).toBe("seal");
    });

    test("forbidden actions change nothing", async () => {
      const id = await open();
      const dispatcher = person("dispatcher");
      const technician = person("technician");
      const denied = { error: "Bu əməliyyata icazəniz yoxdur." };

      expect(await act(technician, "accept")).toEqual(denied);
      expect(await act(dispatcher, "close")).toEqual({ error: azTickets.errors.notAllowedNow });
      await act(dispatcher, "accept");
      await act(dispatcher, "assign", { technicianId: technician.id });
      const before = await history(id);

      expect(await act(dispatcher, "depart")).toEqual(denied);
      expect(await act(technician, "finish", { text: "x" })).toEqual({
        error: azTickets.errors.notAllowedNow,
      });
      const stale = { status: "accepted" as const, technicianId: null };
      expect(
        await performTicketAction(dispatcher, id, "assign", stale, { technicianId: technician.id }),
      ).toEqual({ error: azTickets.errors.stale });
      expect(await act(dispatcher, "cancel")).toEqual({ error: azTickets.errors.required.reason });
      expect(await performTicketAction(dispatcher, randomUUID(), "note", stale)).toEqual(denied);

      expect(await read()).toMatchObject({ status: "assigned" });
      expect(await history(id)).toEqual(before);
    });

    test("only an active technician can be assigned; the technician can be changed", async () => {
      const w = world();
      await open();
      const dispatcher = person("dispatcher");
      const first = person("technician");
      const second = w.user.otherTechnician.id;
      await act(dispatcher, "accept");

      const unavailable = { error: azTickets.errors.technicianUnavailable };
      expect(await act(dispatcher, "assign", { technicianId: dispatcher.id })).toEqual(unavailable);

      const setActive = async (is_active: boolean) =>
        must(await w.admin.from("profiles").update({ is_active }).eq("id", second));
      try {
        await setActive(false);
        expect(await act(dispatcher, "assign", { technicianId: second })).toEqual(unavailable);
      } finally {
        await setActive(true);
      }

      await act(dispatcher, "assign", { technicianId: first.id });
      await act(first, "depart");
      expect(await act(dispatcher, "assign", { technicianId: first.id })).toEqual({
        error: azTickets.errors.sameTechnician,
      });
      expect(await act(dispatcher, "assign", { technicianId: second })).toHaveProperty("ok");
      expect(await read()).toMatchObject({ status: "assigned", technician_id: second });
      expect(await act(first, "depart")).toEqual({ error: "Bu əməliyyata icazəniz yoxdur." });

      // The history says who each assignment was for.
      const assigned = must(
        await w.admin
          .from("ticket_events")
          .select("technician_id")
          .eq("ticket_id", (await read()).id)
          .eq("event", "ticket.assigned")
          .order("created_at"),
      );
      expect(assigned).toEqual([{ technician_id: first.id }, { technician_id: second }]);
    });

    test("a note leaves the status alone", async () => {
      const id = await open();
      expect(await act(person("dispatcher"), "note", { text: "called" })).toHaveProperty("ok");
      expect(await read()).toMatchObject({ status: "new" });
      expect(await history(id)).toContainEqual({
        event: "ticket.note",
        old_status: null,
        new_status: null,
        actor_id: world().user.dispatcher.id,
        note: "called",
      });
    });

    test("a fridge with an open ticket cannot be archived, but can be moved", async () => {
      const w = world();
      await open();
      const update = (patch: object) =>
        w.user.admin.client.from("equipment").update(patch).eq("id", w.equipment.free);
      expect((await update({ deleted_at: new Date().toISOString() })).error?.code).toBe("23001");

      try {
        must(await update({ customer_id: w.customer.a }));
        expect(await read()).toMatchObject({ customer_id: w.customer.c });
      } finally {
        must(await update({ customer_id: w.customer.c }));
      }
    });

    test("take_rate_limit stops at the limit", async () => {
      const key = `rbac-suite:${randomBytes(6).toString("hex")}`;
      const take = async () =>
        must(
          await world().admin.rpc("take_rate_limit", {
            limit_key: key,
            max_hits: 2,
            window_seconds: 60,
          }),
        );
      try {
        expect([await take(), await take(), await take()]).toEqual([true, true, false]);
      } finally {
        must(await world().admin.from("rate_limits").delete().eq("key", key));
      }
    });

    test.each(["anon", "dispatcher", "admin"] as const)(
      "the ticket functions are closed to %s",
      async (who) => {
        const w = world();
        const db = who === "anon" ? w.anon : w.user[who].client;
        expectDenied(await db.rpc("assignable_technicians"));
        expectDenied(
          await db.rpc("take_rate_limit", { limit_key: "x", max_hits: 1, window_seconds: 1 }),
        );
        expectDenied(
          await db.rpc("create_ticket", {
            p_id: randomUUID(),
            p_qr_token: token,
            p_fault_type: "other",
            p_contact_phone: "+994501234567",
          }),
        );
        expectDenied(
          await db.rpc("change_ticket", {
            p_ticket_id: w.ticket.unassigned,
            p_actor_id: randomUUID(),
            p_event: "ticket.status_changed",
            p_expected_status: "new",
            p_new_status: "accepted",
          }),
        );
        expectDenied(await db.from("rate_limits").select("id"));
      },
    );
  });
}
```

## `tests/rbac/suites/writes.ts`

```ts
// Writes that must be rejected, each next to a positive control.
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { ROLE_KEYS, ROLE_PERMISSIONS, type Permission } from "@/lib/rbac/permissions";
import {
  EMAIL_DOMAIN,
  expectDenied,
  MARK,
  must,
  TEST_PERMISSION,
  withOverrides,
  type World,
} from "../fixtures";

type Row = Record<string, unknown>;

interface ServerOnlyTable {
  /** A valid new row, and the columns that identify it. */
  row: (w: World) => Row;
  key: string[];
  patch: Row;
  /** An existing fixture row to attack with update and delete. */
  target: (w: World) => Record<string, string>;
}

/** Tables that no signed-in user may write, super admin included. */
const SERVER_ONLY: Record<string, ServerOnlyTable> = {
  owner_companies: {
    row: () => ({ name: `${MARK}: forged` }),
    key: ["name"],
    patch: { name: `${MARK}: tampered` },
    target: (w) => ({ id: w.company }),
  },
  roles: {
    row: () => ({ key: "rbac_suite_forged", name: `${MARK}: forged` }),
    key: ["key"],
    patch: { is_protected: true },
    target: (w) => ({ id: w.roleId.test }),
  },
  permissions: {
    row: () => ({ key: "rbac_suite.forged" }),
    key: ["key"],
    patch: { key: "rbac_suite.tampered" },
    target: () => ({ key: TEST_PERMISSION }),
  },
  role_permissions: {
    row: (w) => ({ role_id: w.roleId.test, permission_key: "reports.view" }),
    key: ["role_id", "permission_key"],
    patch: { permission_key: "users.view" },
    target: (w) => ({ role_id: w.roleId.test, permission_key: TEST_PERMISSION }),
  },
  user_permissions: {
    row: (w) => ({
      user_id: w.user.otherTechnician.id,
      permission_key: "reports.view",
      granted: true,
    }),
    key: ["user_id", "permission_key"],
    patch: { granted: true },
    target: (w) => ({ user_id: w.user.technician.id, permission_key: "reports.view" }),
  },
  profiles: {
    row: (w) => ({ id: w.user.orphan.id, full_name: `${MARK}: forged`, role_id: w.roleId.admin }),
    key: ["id"],
    patch: { full_name: `${MARK}: tampered` },
    target: (w) => ({ id: w.user.otherTechnician.id }),
  },
  tickets: {
    row: (w) => ({
      equipment_id: w.equipment.free,
      customer_id: w.customer.c,
      fault_type: "door",
      contact_phone: "+994500000000",
      external_ref: `${MARK}: forged`,
    }),
    key: ["external_ref"],
    patch: { status: "closed" },
    target: (w) => ({ id: w.ticket.a }),
  },
  ticket_events: {
    row: (w) => ({ ticket_id: w.ticket.a, event: `${MARK}.forged` }),
    key: ["event"],
    patch: { note: "tampered" },
    target: (w) => ({ ticket_id: w.ticket.a }),
  },
  attachments: {
    row: (w) => ({ ticket_id: w.ticket.a, path: `${MARK}/forged.jpg`, kind: "photo" }),
    key: ["path"],
    patch: { kind: "video" },
    target: (w) => ({ ticket_id: w.ticket.a }),
  },
  outbox: {
    row: () => ({ event: `${MARK}.forged`, channel: "telegram", payload: {} }),
    key: ["event"],
    patch: { status: "sent" },
    target: () => ({ event: `${MARK}.fixture` }),
  },
};

const keyOf = (spec: ServerOnlyTable, row: Row) =>
  Object.fromEntries(spec.key.map((k) => [k, row[k] as string]));

const equipmentCode = () => `RBAC-${randomBytes(6).toString("hex")}`;

interface Resource {
  table: "customers" | "equipment";
  editColumn: "address" | "model";
  newRow: (w: World) => Row;
  /** The row of the technician's own ticket, so that they can at least see it. */
  target: (w: World) => string;
}

const RESOURCES: Resource[] = [
  {
    table: "customers",
    editColumn: "address",
    newRow: () => ({
      name: `${MARK}: new ${randomBytes(6).toString("hex")}`,
      address: "address",
    }),
    target: (w) => w.customer.a,
  },
  {
    table: "equipment",
    editColumn: "model",
    newRow: (w) => ({
      code: equipmentCode(),
      customer_id: w.customer.c,
      owner_company_id: w.company,
    }),
    // No ticket on it: a fridge with an open one cannot be archived.
    target: (w) => w.equipment.free,
  },
];

/** The operations of one resource, as one user, on the target row. */
function operations(w: World, resource: Resource, persona: keyof World["user"]) {
  const db = w.user[persona].client;
  const id = resource.target(w);
  const update = (patch: Row) => db.from(resource.table).update(patch).eq("id", id).select("id");
  const row = resource.newRow(w);
  const identity = "name" in row ? "name" : "code";
  return {
    insert: () => db.from(resource.table).insert(row),
    inserted: async () =>
      must(await w.admin.from(resource.table).select("id").eq(identity, row[identity] as string)),
    edit: () => update({ [resource.editColumn]: "changed" }),
    archive: () => update({ deleted_at: new Date().toISOString() }),
    restore: () => update({ deleted_at: null }),
    editAndArchive: () =>
      update({ [resource.editColumn]: "changed", deleted_at: new Date().toISOString() }),
    state: async () =>
      must(
        await w.admin
          .from(resource.table)
          .select(`${resource.editColumn}, deleted_at`)
          .eq("id", id)
          .single(),
      ) as unknown as Record<string, string | null>,
    reset: async () =>
      must(
        await w.admin
          .from(resource.table)
          .update({
            [resource.editColumn]: resource.table === "customers" ? "address" : "model",
            deleted_at: null,
          })
          .eq("id", id),
      ),
  };
}

export function writeTests(world: () => World) {
  describe("server-only tables: the service_role may do what is denied below", () => {
    test.each(Object.keys(SERVER_ONLY))("%s", async (table) => {
      const w = world();
      const spec = SERVER_ONLY[table];
      const row = spec.row(w);
      expect(must(await w.admin.from(table).insert(row).select())).toHaveLength(1);
      try {
        expect(
          must(await w.admin.from(table).update(spec.patch).match(keyOf(spec, row)).select()),
        ).toHaveLength(1);
      } finally {
        const patched = keyOf(spec, { ...row, ...spec.patch });
        expect(must(await w.admin.from(table).delete().match(patched).select())).toHaveLength(1);
      }
    });
  });

  describe.each([...ROLE_KEYS, "anon" as const])("server-only tables as %s", (actor) => {
    test.each(Object.keys(SERVER_ONLY))("cannot insert, update or delete %s", async (table) => {
      const w = world();
      const spec = SERVER_ONLY[table];
      const db = actor === "anon" ? w.anon : w.user[actor].client;
      const row = spec.row(w);
      const target = spec.target(w);
      const read = async (match: Record<string, string>) =>
        must(await w.admin.from(table).select("*").match(match));

      const before = await read(target);
      expect(before?.length).toBeGreaterThan(0);

      expectDenied(await db.from(table).insert(row));
      expectDenied(await db.from(table).update(spec.patch).match(target));
      expectDenied(await db.from(table).delete().match(target));

      expect(await read(keyOf(spec, row))).toEqual([]);
      expect(await read(target)).toEqual(before);
    });
  });

  describe("privilege escalation", () => {
    test.each(ROLE_KEYS)("%s cannot change their own role", async (role) => {
      const w = world();
      const { id, client } = w.user[role];
      const wanted = role === "super_admin" ? w.roleId.admin : w.roleId.super_admin;
      expectDenied(await client.from("profiles").update({ role_id: wanted }).eq("id", id));
      expectDenied(await client.from("profiles").upsert({ id, full_name: "x", role_id: wanted }));
      const profile = must(await w.admin.from("profiles").select("role_id").eq("id", id).single());
      expect(profile).toEqual({ role_id: w.roleId[role] });
    });

    test.each(ROLE_KEYS)("%s cannot grant a permission to themselves", async (role) => {
      const w = world();
      const { id, client } = w.user[role];
      const row = { user_id: id, permission_key: "users.manage_admins", granted: true };
      expectDenied(await client.from("user_permissions").insert(row));
      // Turning the existing "taken away" row into a grant.
      expectDenied(
        await client.from("user_permissions").update({ granted: true }).eq("user_id", id),
      );
      const mine = must(
        await w.admin.from("user_permissions").select("granted").eq("user_id", id),
      );
      expect(mine).toEqual([{ granted: false }]);
    });

    test.each(ROLE_KEYS)("%s cannot add a permission to their own role", async (role) => {
      const w = world();
      // A permission the role lacks; the super admin lacks only tickets.work.
      const permission_key: Permission =
        role === "super_admin" || role === "admin" ? "tickets.work" : "users.manage_admins";
      expect(ROLE_PERMISSIONS[role]).not.toContain(permission_key);
      const row = { role_id: w.roleId[role], permission_key };
      const result = await w.user[role].client.from("role_permissions").insert(row);
      // This is a seeded role: undo before asserting, in case the insert got through.
      const leaked = must(await w.admin.from("role_permissions").delete().match(row).select());
      expectDenied(result);
      expect(leaked).toEqual([]);
    });

    test("self sign-up is disabled", async () => {
      const { data, error } = await world().anon.auth.signUp({
        email: `signup-${randomBytes(4).toString("hex")}@${EMAIL_DOMAIN}`,
        password: randomBytes(24).toString("base64url"),
      });
      expect(error?.code).toBe("signup_disabled");
      expect(data.user).toBeNull();
    });
  });

  describe.each(RESOURCES)("$table", (resource) => {
    const { table, editColumn } = resource;
    const original = table === "customers" ? "address" : "model";

    // A store with equipment cannot be archived, so its fridge is elsewhere meanwhile.
    // The technician still sees the store through the ticket.
    const moveFridge = async (to: "a" | "c") => {
      if (table !== "customers") return;
      const { admin, customer, equipment } = world();
      must(await admin.from("equipment").update({ customer_id: customer[to] }).eq("id", equipment.a));
    };
    beforeAll(() => moveFridge("c"));
    afterAll(() => moveFridge("a"));

    describe.each(ROLE_KEYS)("as %s", (role) => {
      const can = (action: string) =>
        (ROLE_PERMISSIONS[role] as readonly string[]).includes(`${table}.${action}`);

      test(`insert needs ${table}.create`, async () => {
        const ops = operations(world(), resource, role);
        const result = await ops.insert();
        if (can("create")) {
          expect(result.error).toBeNull();
          expect(await ops.inserted()).toHaveLength(1);
        } else {
          expectDenied(result);
          expect(await ops.inserted()).toEqual([]);
        }
      });

      test(`edit needs ${table}.edit`, async () => {
        const ops = operations(world(), resource, role);
        try {
          const result = await ops.edit();
          // RLS filters the row out: no error, zero rows.
          expect(must(result)).toHaveLength(can("edit") ? 1 : 0);
          expect((await ops.state())[editColumn]).toBe(can("edit") ? "changed" : original);
        } finally {
          await ops.reset();
        }
      });

      test(`archive and restore need ${table}.delete`, async () => {
        const ops = operations(world(), resource, role);
        const allowed = can("delete") ? 1 : 0;
        try {
          expect(must(await ops.archive())).toHaveLength(allowed);
          expect((await ops.state()).deleted_at === null).toBe(!allowed);

          must(
            await world()
              .admin.from(table)
              .update({ deleted_at: new Date().toISOString() })
              .eq("id", resource.target(world())),
          );
          expect(must(await ops.restore())).toHaveLength(allowed);
          expect((await ops.state()).deleted_at === null).toBe(Boolean(allowed));
        } finally {
          await ops.reset();
        }
      });

      test("hard delete is refused", async () => {
        const w = world();
        // A row nothing refers to, so that only the permission can stop the delete.
        const { id } = must(
          await w.admin.from(table).insert(resource.newRow(w)).select("id").single(),
        ) as { id: string };
        expectDenied(await w.user[role].client.from(table).delete().eq("id", id));
        // Positive control: the row was still there and can be deleted by the server.
        expect(must(await w.admin.from(table).delete().eq("id", id).select("id"))).toHaveLength(1);
      });
    });

    test("anon cannot insert, update or delete", async () => {
      const w = world();
      const id = resource.target(w);
      const read = async () => must(await w.admin.from(table).select("*").eq("id", id));
      const row = resource.newRow(w);
      const identity = table === "customers" ? "name" : "code";
      const before = await read();
      expect(before).toHaveLength(1);

      expectDenied(await w.anon.from(table).insert(row));
      expectDenied(await w.anon.from(table).update({ [editColumn]: "changed" }).eq("id", id));
      expectDenied(await w.anon.from(table).delete().eq("id", id));

      const inserted = w.admin.from(table).select("id").eq(identity, row[identity] as string);
      expect(must(await inserted)).toEqual([]);
      expect(await read()).toEqual(before);
    });

    describe("each permission on its own (dispatcher with one override)", () => {
      const withOnly = (action: string, fn: (ops: ReturnType<typeof operations>) => Promise<void>) =>
        withOverrides(world(), "dispatcher", { [`${table}.${action}`]: true }, async () => {
          const ops = operations(world(), resource, "dispatcher");
          try {
            await fn(ops);
          } finally {
            await ops.reset();
          }
        });
      const untouched = { [editColumn]: original, deleted_at: null };

      test(".create allows insert only", async () => {
        await withOnly("create", async (ops) => {
          expect((await ops.insert()).error).toBeNull();
          expect(await ops.inserted()).toHaveLength(1);
          expect(must(await ops.edit())).toEqual([]);
          expect(must(await ops.archive())).toEqual([]);
          expect(await ops.state()).toEqual(untouched);
        });
      });

      test(".edit does not allow archiving, restoring or inserting", async () => {
        await withOnly("edit", async (ops) => {
          expectDenied(await ops.insert());
          expectDenied(await ops.archive());
          expectDenied(await ops.editAndArchive());
          expect(await ops.state()).toEqual(untouched);

          expect(must(await ops.edit())).toHaveLength(1);

          const archivedAt = new Date().toISOString();
          must(
            await world()
              .admin.from(table)
              .update({ deleted_at: archivedAt })
              .eq("id", resource.target(world())),
          );
          expectDenied(await ops.restore());
          expect((await ops.state()).deleted_at).not.toBeNull();
        });
      });

      test(".delete does not allow editing or inserting", async () => {
        await withOnly("delete", async (ops) => {
          expectDenied(await ops.insert());
          expectDenied(await ops.edit());
          expectDenied(await ops.editAndArchive());
          expect(await ops.state()).toEqual(untouched);

          expect(must(await ops.archive())).toHaveLength(1);
          expect(must(await ops.restore())).toHaveLength(1);
        });
      });
    });
  });

  describe("columns that users never choose (as super admin)", () => {
    const forged = "00000000-0000-4000-8000-00000000f0f0";
    const longAgo = "2000-01-01T00:00:00Z";
    let rows: { customers: Row; equipment: Row };
    const db = () => world().user.super_admin.client;

    beforeAll(() => {
      rows = {
        customers: RESOURCES[0].newRow(world()),
        equipment: RESOURCES[1].newRow(world()),
      };
    });
    afterAll(async () => {
      // Only if a forbidden insert got through.
      must(await world().admin.from("equipment").delete().eq("code", rows.equipment.code as string));
      must(await world().admin.from("customers").delete().eq("name", rows.customers.name as string));
    });

    test.each([
      ["equipment", "qr_token", "chosen-token"],
      ["equipment", "id", forged],
      ["equipment", "created_at", longAgo],
      ["equipment", "deleted_at", longAgo],
      ["customers", "id", forged],
      ["customers", "created_at", longAgo],
      ["customers", "deleted_at", longAgo],
    ] as const)("insert into %s cannot set %s", async (table, name, value) => {
      expectDenied(await db().from(table).insert({ ...rows[table], [name]: value }));
    });

    test.each([
      ["equipment", "qr_token", "chosen-token"],
      ["equipment", "id", forged],
      ["equipment", "created_at", longAgo],
      ["equipment", "updated_at", longAgo],
      ["customers", "id", forged],
      ["customers", "created_at", longAgo],
      ["customers", "updated_at", longAgo],
    ] as const)("update of %s cannot change %s", async (table, name, value) => {
      const w = world();
      const id = table === "equipment" ? w.equipment.a : w.customer.a;
      const read = async () => must(await w.admin.from(table).select("*").eq("id", id).single());
      const before = await read();
      expectDenied(await db().from(table).update({ [name]: value }).eq("id", id));
      expect(await read()).toEqual(before);
    });

    test("a new fridge gets its code and random qr_token from the database", async () => {
      const w = world();
      const insert = async () =>
        must(
          await db()
            .from("equipment")
            .insert({ customer_id: w.customer.c, owner_company_id: w.company })
            .select("code, qr_token")
            .single(),
        ) as { code: string; qr_token: string };
      const first = await insert();
      const second = await insert();
      expect(first.code).toMatch(/^AZ-\d{6}$/);
      expect(first.qr_token).toMatch(/^[0-9a-f]{32}$/);
      expect(second.qr_token).not.toBe(first.qr_token);
    });
  });
}
```
