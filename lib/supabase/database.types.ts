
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
                    "attempts": number,"channel": string,"created_at": string,"event": string,"id": string,"last_error": string | null,"next_attempt_at": string,"payload": NonNullable<Json>,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"channel": string,"created_at"?: string,"event": string,"id"?: string,"last_error"?: string | null,"next_attempt_at"?: string,"payload": NonNullable<Json>,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "attempts"?: number,"channel"?: string,"created_at"?: string,"event"?: string,"id"?: string,"last_error"?: string | null,"next_attempt_at"?: string,"payload"?: NonNullable<Json>,"status"?: string,"updated_at"?: string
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
                },"telegram_links": {
                  Row: {
                    "code": string,"expires_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"expires_at": string,"user_id": string
                  }
                  Update: {
                    "code"?: string,"expires_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "telegram_links_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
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
"claim_outbox":
{ Args: { "p_limit"?: number }; Returns: {
              "attempts": number,
"channel": string,
"created_at": string,
"event": string,
"id": string,
"last_error": string | null,
"next_attempt_at": string,
"payload": NonNullable<Json>,
"status": string,
"updated_at": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "outbox"
        isOneToOne: false
        isSetofReturn: true
      } },
"create_ticket":
{ Args: { "p_contact_phone": string,"p_description"?: string,"p_external_ref"?: string,"p_fault_type": Database["public"]['Enums']["fault_type"],"p_files"?: Json,"p_id": string,"p_qr_token": string,"p_source"?: string }; Returns: number
                           },
"has_permission":
{ Args: { "perm": string }; Returns: boolean
                           },
"is_active_user":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"manageable_user_ids":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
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
