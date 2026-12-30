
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
                    "content_type": string,"created_at": string,"file_name": string,"id": string,"message_id": string,"size_bytes": number,"storage_path": string,"uploaded_by": string | null,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content_type": string,"created_at"?: string,"file_name": string,"id"?: string,"message_id": string,"size_bytes": number,"storage_path": string,"uploaded_by"?: string | null,"workspace_id": string
                  }
                  Update: {
                    "content_type"?: string,"created_at"?: string,"file_name"?: string,"id"?: string,"message_id"?: string,"size_bytes"?: number,"storage_path"?: string,"uploaded_by"?: string | null,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attachments_uploaded_by_fkey"
      columns: ["uploaded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attachments_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attachments_workspace_id_message_id_fkey"
      columns: ["workspace_id","message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"conversations": {
                  Row: {
                    "channel": Database["public"]['Enums']["conversation_channel"],"created_at": string,"customer_id": string,"id": string,"last_message_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "channel": Database["public"]['Enums']["conversation_channel"],"created_at"?: string,"customer_id": string,"id"?: string,"last_message_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "channel"?: Database["public"]['Enums']["conversation_channel"],"created_at"?: string,"customer_id"?: string,"id"?: string,"last_message_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversations_workspace_id_customer_id_fkey"
      columns: ["workspace_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "conversations_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"customer_tags": {
                  Row: {
                    "created_at": string,"customer_id": string,"tag_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_id": string,"tag_id": string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"customer_id"?: string,"tag_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_tags_workspace_id_customer_id_fkey"
      columns: ["workspace_id","customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "customer_tags_workspace_id_tag_id_fkey"
      columns: ["workspace_id","tag_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "created_at": string,"email": string | null,"id": string,"last_seen_at": string | null,"name": string | null,"notes": string | null,"phone": string | null,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"id"?: string,"last_seen_at"?: string | null,"name"?: string | null,"notes"?: string | null,"phone"?: string | null,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"id"?: string,"last_seen_at"?: string | null,"name"?: string | null,"notes"?: string | null,"phone"?: string | null,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "author_user_id": string | null,"body": string,"conversation_id": string,"created_at": string,"id": string,"search": unknown,"type": Database["public"]['Enums']["message_type"],"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_user_id"?: string | null,"body": string,"conversation_id": string,"created_at"?: string,"id"?: string,"search"?: never,"type": Database["public"]['Enums']["message_type"],"workspace_id": string
                  }
                  Update: {
                    "author_user_id"?: string | null,"body"?: string,"conversation_id"?: string,"created_at"?: string,"id"?: string,"search"?: never,"type"?: Database["public"]['Enums']["message_type"],"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_author_user_id_fkey"
      columns: ["author_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_workspace_id_conversation_id_fkey"
      columns: ["workspace_id","conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "messages_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"read_at": string | null,"ticket_id": string | null,"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind": string,"read_at"?: string | null,"ticket_id"?: string | null,"user_id": string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"read_at"?: string | null,"ticket_id"?: string | null,"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_workspace_id_ticket_id_fkey"
      columns: ["workspace_id","ticket_id"]
isOneToOne: false
      referencedRelation: "tickets"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "notifications_workspace_id_user_id_fkey"
      columns: ["workspace_id","user_id"]
isOneToOne: false
      referencedRelation: "workspace_members"
      referencedColumns: ["workspace_id","user_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"full_name": string,"id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"full_name"?: string,"id": string,"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"full_name"?: string,"id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"sla_policies": {
                  Row: {
                    "first_response_minutes": number,"priority": Database["public"]['Enums']["ticket_priority"],"resolution_minutes": number | null,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "first_response_minutes": number,"priority": Database["public"]['Enums']["ticket_priority"],"resolution_minutes"?: number | null,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "first_response_minutes"?: number,"priority"?: Database["public"]['Enums']["ticket_priority"],"resolution_minutes"?: number | null,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sla_policies_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"tags": {
                  Row: {
                    "color": string | null,"created_at": string,"id": string,"name": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string | null,"created_at"?: string,"id"?: string,"name": string,"workspace_id": string
                  }
                  Update: {
                    "color"?: string | null,"created_at"?: string,"id"?: string,"name"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tags_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"ticket_categories": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ticket_categories_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"ticket_events": {
                  Row: {
                    "actor_user_id": string | null,"created_at": string,"from_value": string | null,"id": string,"kind": string,"ticket_id": string,"to_value": string | null,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_user_id"?: string | null,"created_at"?: string,"from_value"?: string | null,"id"?: string,"kind": string,"ticket_id": string,"to_value"?: string | null,"workspace_id": string
                  }
                  Update: {
                    "actor_user_id"?: string | null,"created_at"?: string,"from_value"?: string | null,"id"?: string,"kind"?: string,"ticket_id"?: string,"to_value"?: string | null,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ticket_events_actor_user_id_fkey"
      columns: ["actor_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ticket_events_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ticket_events_workspace_id_ticket_id_fkey"
      columns: ["workspace_id","ticket_id"]
isOneToOne: false
      referencedRelation: "tickets"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"ticket_tags": {
                  Row: {
                    "created_at": string,"tag_id": string,"ticket_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"tag_id": string,"ticket_id": string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"tag_id"?: string,"ticket_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ticket_tags_workspace_id_tag_id_fkey"
      columns: ["workspace_id","tag_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "ticket_tags_workspace_id_ticket_id_fkey"
      columns: ["workspace_id","ticket_id"]
isOneToOne: false
      referencedRelation: "tickets"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"tickets": {
                  Row: {
                    "assignee_id": string | null,"category_id": string | null,"closed_at": string | null,"conversation_id": string,"created_at": string,"created_by": string | null,"csat_at": string | null,"csat_comment": string | null,"csat_score": number | null,"first_response_at": string | null,"first_response_due_at": string | null,"id": string,"number": number,"priority": Database["public"]['Enums']["ticket_priority"],"resolution_due_at": string | null,"resolved_at": string | null,"status": Database["public"]['Enums']["ticket_status"],"subject": string,"updated_at": string,"version": number,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assignee_id"?: string | null,"category_id"?: string | null,"closed_at"?: string | null,"conversation_id": string,"created_at"?: string,"created_by"?: string | null,"csat_at"?: string | null,"csat_comment"?: string | null,"csat_score"?: number | null,"first_response_at"?: string | null,"first_response_due_at"?: string | null,"id"?: string,"number": number,"priority"?: Database["public"]['Enums']["ticket_priority"],"resolution_due_at"?: string | null,"resolved_at"?: string | null,"status"?: Database["public"]['Enums']["ticket_status"],"subject": string,"updated_at"?: string,"version"?: number,"workspace_id": string
                  }
                  Update: {
                    "assignee_id"?: string | null,"category_id"?: string | null,"closed_at"?: string | null,"conversation_id"?: string,"created_at"?: string,"created_by"?: string | null,"csat_at"?: string | null,"csat_comment"?: string | null,"csat_score"?: number | null,"first_response_at"?: string | null,"first_response_due_at"?: string | null,"id"?: string,"number"?: number,"priority"?: Database["public"]['Enums']["ticket_priority"],"resolution_due_at"?: string | null,"resolved_at"?: string | null,"status"?: Database["public"]['Enums']["ticket_status"],"subject"?: string,"updated_at"?: string,"version"?: number,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tickets_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tickets_workspace_id_assignee_id_fkey"
      columns: ["workspace_id","assignee_id"]
isOneToOne: false
      referencedRelation: "workspace_members"
      referencedColumns: ["workspace_id","user_id"]
    },{
      foreignKeyName: "tickets_workspace_id_category_id_fkey"
      columns: ["workspace_id","category_id"]
isOneToOne: false
      referencedRelation: "ticket_categories"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "tickets_workspace_id_conversation_id_fkey"
      columns: ["workspace_id","conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "tickets_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"widget_settings": {
                  Row: {
                    "allowed_origins": (string)[],"enabled": boolean,"greeting": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allowed_origins"?: (string)[],"enabled"?: boolean,"greeting"?: string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "allowed_origins"?: (string)[],"enabled"?: boolean,"greeting"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "widget_settings_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: true
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspace_invitations": {
                  Row: {
                    "accepted_at": string | null,"created_at": string,"email": string,"expires_at": string,"id": string,"invited_by": string | null,"revoked_at": string | null,"role": Database["public"]['Enums']["workspace_role"],"token_hash": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"created_at"?: string,"email": string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"revoked_at"?: string | null,"role": Database["public"]['Enums']["workspace_role"],"token_hash": string,"workspace_id": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"created_at"?: string,"email"?: string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"revoked_at"?: string | null,"role"?: Database["public"]['Enums']["workspace_role"],"token_hash"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workspace_invitations_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workspace_invitations_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspace_members": {
                  Row: {
                    "created_at": string,"role": Database["public"]['Enums']["workspace_role"],"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"role": Database["public"]['Enums']["workspace_role"],"user_id": string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"role"?: Database["public"]['Enums']["workspace_role"],"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workspace_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workspace_members_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspaces": {
                  Row: {
                    "brand_color": string | null,"business_hours": NonNullable<Json>,"created_at": string,"created_by": string | null,"id": string,"name": string,"onboarding_completed_at": string | null,"slug": string,"timezone": string,"updated_at": string,"website_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "brand_color"?: string | null,"business_hours"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"id"?: string,"name": string,"onboarding_completed_at"?: string | null,"slug": string,"timezone"?: string,"updated_at"?: string,"website_url"?: string | null
                  }
                  Update: {
                    "brand_color"?: string | null,"business_hours"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"id"?: string,"name"?: string,"onboarding_completed_at"?: string | null,"slug"?: string,"timezone"?: string,"updated_at"?: string,"website_url"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "workspaces_created_by_fkey"
      columns: ["created_by"]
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
            "accept_invitation":
{ Args: { "p_token": string }; Returns: string
                           },
"create_invitation":
{ Args: { "p_email": string,"p_role": Database["public"]['Enums']["workspace_role"],"p_workspace_id": string }; Returns: string
                           },
"create_ticket":
{ Args: { "p_assignee_id"?: string,"p_category_id"?: string,"p_customer_email"?: string,"p_customer_id"?: string,"p_customer_name"?: string,"p_message": string,"p_priority"?: Database["public"]['Enums']["ticket_priority"],"p_subject": string,"p_workspace_id": string }; Returns: {
              "ticket_id": string,"ticket_number": number
            }[]
                           },
"create_workspace":
{ Args: { "p_name": string,"p_slug": string,"p_timezone"?: string }; Returns: {
              "brand_color": string | null,
"business_hours": NonNullable<Json>,
"created_at": string,
"created_by": string | null,
"id": string,
"name": string,
"onboarding_completed_at": string | null,
"slug": string,
"timezone": string,
"updated_at": string,
"website_url": string | null
            }
                          SetofOptions: {
        from: "*"
        to: "workspaces"
        isOneToOne: true
        isSetofReturn: false
      } },
"get_invitation":
{ Args: { "p_token": string }; Returns: {
              "email": string,"inviter_name": string,"role": Database["public"]['Enums']["workspace_role"],"status": string,"workspace_name": string,"workspace_slug": string
            }[]
                           },
"get_workspace_members":
{ Args: { "p_workspace_id": string }; Returns: {
              "email": string,"full_name": string,"joined_at": string,"role": Database["public"]['Enums']["workspace_role"],"user_id": string
            }[]
                           },
"is_workspace_slug_available":
{ Args: { "p_slug": string }; Returns: boolean
                           },
"transfer_ownership":
{ Args: { "p_new_owner": string,"p_workspace_id": string }; Returns: undefined
                           }
          }
          Enums: {
            "conversation_channel": "widget"|"manual","message_type": "customer"|"agent"|"ai"|"internal_note"|"system","ticket_priority": "low"|"normal"|"high"|"urgent","ticket_status": "open"|"in_progress"|"pending_customer"|"resolved"|"closed","workspace_role": "owner"|"admin"|"agent"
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
            "conversation_channel": ["widget", "manual"],"message_type": ["customer", "agent", "ai", "internal_note", "system"],"ticket_priority": ["low", "normal", "high", "urgent"],"ticket_status": ["open", "in_progress", "pending_customer", "resolved", "closed"],"workspace_role": ["owner", "admin", "agent"]
          }
        }
} as const
