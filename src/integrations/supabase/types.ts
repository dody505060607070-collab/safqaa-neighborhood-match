export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_employees: {
        Row: {
          active: boolean
          created_at: string
          id: string
          job_title: string
          name: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          job_title?: string
          name: string
          phone: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          job_title?: string
          name?: string
          phone?: string
        }
        Relationships: []
      }
      admin_records: {
        Row: {
          created_at: string
          created_by: string
          data: NonNullable<Json>
          id: string
          kind: string
          subject_id: string
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          data?: NonNullable<Json>
          id?: string
          kind: string
          subject_id?: string
          updated_at?: string
          updated_by?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          data?: NonNullable<Json>
          id?: string
          kind?: string
          subject_id?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: []
      }
      app_events: {
        Row: {
          created_at: string
          id: string
          kind: string
          path: string
          session_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          path?: string
          session_id: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          path?: string
          session_id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor: string | null
          at: string
          detail: Json | null
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          at?: string
          detail?: Json | null
          id?: string
        }
        Update: {
          action?: string
          actor?: string | null
          at?: string
          detail?: Json | null
          id?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string | null
          handled: boolean
          handled_at: string | null
          id: string
          message: string
          name: string
          phone: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          handled?: boolean
          handled_at?: string | null
          id?: string
          message: string
          name: string
          phone: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          handled?: boolean
          handled_at?: string | null
          id?: string
          message?: string
          name?: string
          phone?: string
          user_id?: string | null
        }
        Relationships: []
      }
      contract_requests: {
        Row: {
          attachment_paths: string[]
          city: string
          company: string
          contact_name: string
          created_at: string
          email: string | null
          employee_id: string | null
          follow_up_at: string | null
          id: string
          notes: string | null
          phone: string
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          attachment_paths?: string[]
          city: string
          company: string
          contact_name: string
          created_at?: string
          email?: string | null
          employee_id?: string | null
          follow_up_at?: string | null
          id?: string
          notes?: string | null
          phone: string
          status?: string
          user_id?: string | null
        }
        Update: {
          attachment_paths?: string[]
          city?: string
          company?: string
          contact_name?: string
          created_at?: string
          email?: string | null
          employee_id?: string | null
          follow_up_at?: string | null
          id?: string
          notes?: string | null
          phone?: string
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contract_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "admin_employees"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_reports: {
        Row: {
          created_at: string
          decision_reason: string
          id: string
          message_id: string | null
          office_id: string
          reason: string
          reported_user_id: string
          reporter_id: string
          request_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decision_reason?: string
          id?: string
          message_id?: string | null
          office_id: string
          reason: string
          reported_user_id: string
          reporter_id?: string
          request_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          decision_reason?: string
          id?: string
          message_id?: string | null
          office_id?: string
          reason?: string
          reported_user_id?: string
          reporter_id?: string
          request_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_reports_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "market_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_reports_office_id_fkey"
            columns: ["office_id"]
            isOneToOne: false
            referencedRelation: "office_profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "conversation_reports_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "market_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      market_messages: {
        Row: {
          attachments: NonNullable<Json>
          body: string
          client_id: string | null
          created_at: string
          id: string
          offer_id: string | null
          office_id: string
          request_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          body?: string
          client_id?: string | null
          created_at?: string
          id?: string
          offer_id?: string | null
          office_id: string
          request_id: string
          sender_id?: string
        }
        Update: {
          attachments?: NonNullable<Json>
          body?: string
          client_id?: string | null
          created_at?: string
          id?: string
          offer_id?: string | null
          office_id?: string
          request_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "market_messages_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "market_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      market_offers: {
        Row: {
          client_id: string | null
          created_at: string
          data: NonNullable<Json>
          id: string
          office_id: string
          request_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          data: NonNullable<Json>
          id: string
          office_id?: string
          request_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          office_id?: string
          request_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "market_offers_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "market_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      market_reports: {
        Row: {
          created_at: string
          decision_reason: string
          id: string
          offer_id: string
          reason: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decision_reason?: string
          id?: string
          offer_id: string
          reason: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          decision_reason?: string
          id?: string
          offer_id?: string
          reason?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "market_reports_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "market_offers"
            referencedColumns: ["id"]
          },
        ]
      }
      market_requests: {
        Row: {
          city: string
          client_id: string
          created_at: string
          data: NonNullable<Json>
          districts: string[]
          id: string
          purpose: string
          status: string
          type: string
          updated_at: string
          request_details_text: string | null
        }
        ComputedFields: "request_details_text"
        Insert: {
          city: string
          client_id?: string
          created_at?: string
          data: NonNullable<Json>
          districts?: string[]
          id: string
          purpose: string
          status?: string
          type: string
          updated_at?: string
        }
        Update: {
          city?: string
          client_id?: string
          created_at?: string
          data?: NonNullable<Json>
          districts?: string[]
          id?: string
          purpose?: string
          status?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      morning_deliveries: {
        Row: {
          accepted_at: string | null
          config_id: string
          created_at: string
          day: string
          error: string | null
          id: string
          payload: string
          phone: string
          state: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          config_id: string
          created_at?: string
          day: string
          error?: string | null
          id?: string
          payload: string
          phone: string
          state?: string
        }
        Update: {
          accepted_at?: string | null
          config_id?: string
          created_at?: string
          day?: string
          error?: string | null
          id?: string
          payload?: string
          phone?: string
          state?: string
        }
        Relationships: [
          {
            foreignKeyName: "morning_deliveries_config_id_fkey"
            columns: ["config_id"]
            isOneToOne: false
            referencedRelation: "admin_records"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          link: string | null
          pushed_at: string | null
          read_at: string | null
          title: string
          user_id: string
          whatsapp_sent_at: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          kind: string
          link?: string | null
          pushed_at?: string | null
          read_at?: string | null
          title: string
          user_id: string
          whatsapp_sent_at?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          link?: string | null
          pushed_at?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
          whatsapp_sent_at?: string | null
        }
        Relationships: []
      }
      office_members: {
        Row: {
          created_at: string
          email: string
          id: string
          office_id: string
          role: string
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          office_id: string
          role?: string
          status?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          office_id?: string
          role?: string
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "office_members_office_id_fkey"
            columns: ["office_id"]
            isOneToOne: false
            referencedRelation: "office_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      office_profiles: {
        Row: {
          admin_note: string | null
          approved_at: string | null
          city: string
          coverage: NonNullable<Json>
          cr: string
          created_at: string
          docs: NonNullable<Json>
          fal: string
          name: string
          phone: string
          purposes: string[]
          status: string
          types: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          approved_at?: string | null
          city?: string
          coverage?: NonNullable<Json>
          cr?: string
          created_at?: string
          docs?: NonNullable<Json>
          fal?: string
          name?: string
          phone?: string
          purposes?: string[]
          status?: string
          types?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          approved_at?: string | null
          city?: string
          coverage?: NonNullable<Json>
          cr?: string
          created_at?: string
          docs?: NonNullable<Json>
          fal?: string
          name?: string
          phone?: string
          purposes?: string[]
          status?: string
          types?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      owner_emails: {
        Row: {
          email: string
        }
        ComputedFields: never
        Insert: {
          email: string
        }
        Update: {
          email?: string
        }
        Relationships: []
      }
      owner_phones: {
        Row: {
          added_at: string
          locked: boolean
          phone: string
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          locked?: boolean
          phone: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          added_at?: string
          locked?: boolean
          phone?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: []
      }
      phone_otps: {
        Row: {
          attempts: number
          code_hash: string
          expires_at: string
          last_sent_at: string
          phone: string
          salt: string
          sends_in_window: number
          sends_window_start: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          expires_at: string
          last_sent_at?: string
          phone: string
          salt: string
          sends_in_window?: number
          sends_window_start?: string
        }
        Update: {
          attempts?: number
          code_hash?: string
          expires_at?: string
          last_sent_at?: string
          phone?: string
          salt?: string
          sends_in_window?: number
          sends_window_start?: string
        }
        Relationships: []
      }
      plans: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          period: string
          price_sar: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          period?: string
          price_sar?: number | null
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          period?: string
          price_sar?: number | null
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          platform: string
          token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          platform?: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          platform?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      request_catalog_options: {
        Row: {
          active: boolean
          id: string
          kind: string
          label_ar: string
          label_en: string
          label_ur: string
          parent: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          id: string
          kind: string
          label_ar: string
          label_en?: string
          label_ur?: string
          parent?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          id?: string
          kind?: string
          label_ar?: string
          label_en?: string
          label_ur?: string
          parent?: string
          updated_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          amount_sar: number | null
          change_reason: string
          contract_id: string | null
          created_at: string
          created_by: string | null
          ends_at: string
          expiry_notified_at: string | null
          free_days: number
          id: string
          lifecycle: string
          office_name: string
          office_user_id: string
          paid_days: number
          plan_id: string | null
          source: string
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          amount_sar?: number | null
          change_reason?: string
          contract_id?: string | null
          created_at?: string
          created_by?: string | null
          ends_at: string
          expiry_notified_at?: string | null
          free_days?: number
          id?: string
          lifecycle?: string
          office_name: string
          office_user_id: string
          paid_days?: number
          plan_id?: string | null
          source?: string
          starts_at?: string
        }
        Update: {
          amount_sar?: number | null
          change_reason?: string
          contract_id?: string | null
          created_at?: string
          created_by?: string | null
          ends_at?: string
          expiry_notified_at?: string | null
          free_days?: number
          id?: string
          lifecycle?: string
          office_name?: string
          office_user_id?: string
          paid_days?: number
          plan_id?: string | null
          source?: string
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          body: string
          category: string
          closure_version: number
          created_at: string
          employee_id: string | null
          id: string
          name: string
          priority: string
          ref: string
          reply: string | null
          status: string
          subject: string
          target_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          category: string
          closure_version?: number
          created_at?: string
          employee_id?: string | null
          id?: string
          name?: string
          priority?: string
          ref?: string
          reply?: string | null
          status?: string
          subject: string
          target_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          body?: string
          category?: string
          closure_version?: number
          created_at?: string
          employee_id?: string | null
          id?: string
          name?: string
          priority?: string
          ref?: string
          reply?: string | null
          status?: string
          subject?: string
          target_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "admin_employees"
            referencedColumns: ["id"]
          },
        ]
      }
      task_deliveries: {
        Row: {
          accepted_at: string | null
          attempts: number
          created_at: string
          error: string | null
          id: string
          next_attempt_at: string
          payload: NonNullable<Json>
          phone: string
          state: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          attempts?: number
          created_at?: string
          error?: string | null
          id?: string
          next_attempt_at?: string
          payload: NonNullable<Json>
          phone: string
          state?: string
          task_id: string
        }
        Update: {
          accepted_at?: string | null
          attempts?: number
          created_at?: string
          error?: string | null
          id?: string
          next_attempt_at?: string
          payload?: NonNullable<Json>
          phone?: string
          state?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_deliveries_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "work_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_ratings: {
        Row: {
          closure_version: number
          created_at: string
          id: string
          score: number
          ticket_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          closure_version: number
          created_at?: string
          id?: string
          score: number
          ticket_id: string
          user_id?: string
        }
        Update: {
          closure_version?: number
          created_at?: string
          id?: string
          score?: number
          ticket_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_ratings_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_replies: {
        Row: {
          actor: string
          body: string
          created_at: string
          id: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          actor?: string
          body: string
          created_at?: string
          id?: string
          ticket_id: string
        }
        Update: {
          actor?: string
          body?: string
          created_at?: string
          id?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_replies_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id?: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_state: {
        Row: {
          data: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          data?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_config: {
        Row: {
          api_key: string
          api_url: string
          id: number
          instance: string
          provider: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          api_key: string
          api_url: string
          id?: number
          instance: string
          provider?: string
          updated_at?: string
        }
        Update: {
          api_key?: string
          api_url?: string
          id?: number
          instance?: string
          provider?: string
          updated_at?: string
        }
        Relationships: []
      }
      work_tasks: {
        Row: {
          assignee: string | null
          attachment_paths: string[]
          created_at: string
          description: string
          due_at: string | null
          employee_id: string | null
          id: string
          links: string[]
          office_id: string | null
          priority: string
          source_key: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignee?: string | null
          attachment_paths?: string[]
          created_at?: string
          description?: string
          due_at?: string | null
          employee_id?: string | null
          id?: string
          links?: string[]
          office_id?: string | null
          priority?: string
          source_key?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assignee?: string | null
          attachment_paths?: string[]
          created_at?: string
          description?: string
          due_at?: string | null
          employee_id?: string | null
          id?: string
          links?: string[]
          office_id?: string | null
          priority?: string
          source_key?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_tasks_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "admin_employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_tasks_office_id_fkey"
            columns: ["office_id"]
            isOneToOne: false
            referencedRelation: "office_profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_office_invite: { Args: { _id: string }; Returns: undefined }
      admin_delete_request: { Args: { _id: string }; Returns: undefined }
      admin_delete_user_data: { Args: { _user: string }; Returns: undefined }
      admin_make_client: { Args: { _user: string }; Returns: undefined }
      admin_make_office: {
        Args: {
          _approve: boolean
          _city: string
          _name: string
          _phone: string
          _user: string
        }
        Returns: undefined
      }
      admin_match_reasons: { Args: { _req: string }; Returns: Json }
      admin_metrics: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_office_detail: { Args: { _office: string }; Returns: Json }
      admin_period_metrics: {
        Args: { _from: string; _to: string }
        Returns: Json
      }
      admin_request_matches: {
        Args: Record<PropertyKey, never>
        Returns: {
          office_id: string
          request_id: string
        }[]
      }
      admin_user_detail: { Args: { _user: string }; Returns: Json }
      admin_users_by_kind: {
        Args: { _kind?: string; _limit?: number; _offset?: number; _q?: string }
        Returns: Json
      }
      admin_users_list: {
        Args: { _limit?: number; _offset?: number; _q?: string }
        Returns: Json
      }
      claim_task_deliveries: {
        Args: { _task?: string }
        Returns: {
          accepted_at: string | null
          attempts: number
          created_at: string
          error: string | null
          id: string
          next_attempt_at: string
          payload: NonNullable<Json>
          phone: string
          state: string
          task_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "task_deliveries"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      delete_own_app_data: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _uid: string }; Returns: boolean }
      manage_office_member: {
        Args: {
          _email: string
          _office: string
          _remove?: boolean
          _role: string
        }
        Returns: undefined
      }
      market_users_blocked: {
        Args: { _first: string; _second: string }
        Returns: boolean
      }
      notify: {
        Args: {
          _body: string
          _kind: string
          _link: string
          _title: string
          _uid: string
        }
        Returns: undefined
      }
      notify_admins: {
        Args: { _body: string; _kind: string; _link: string; _title: string }
        Returns: undefined
      }
      notify_subscription_expiries: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      office_can_receive: {
        Args: { _office: string; _req: string }
        Returns: boolean
      }
      office_entitlement: { Args: { _uid: string }; Returns: string }
      office_history_access: { Args: { _office: string }; Returns: boolean }
      office_names: {
        Args: { _ids: string[] }
        Returns: {
          approved: boolean
          city: string
          name: string
          user_id: string
        }[]
      }
      office_team_manager: { Args: { _office: string }; Returns: boolean }
      office_team_member: { Args: { _office: string }; Returns: boolean }
      phone_auth_identity: {
        Args: { _phone: string }
        Returns: {
          email: string
          id: string
        }[]
      }
      public_office_profile: { Args: { _office: string }; Returns: Json }
      request_details_text: {
        Args: {
          _r: Omit<
            Database["public"]["Tables"]["market_requests"]["Row"],
            Database["public"]["Tables"]["market_requests"]["ComputedFields"]
          >
        }
        Returns: string
      }
      request_task_resend: {
        Args: { _confirmed?: boolean; _task: string }
        Returns: undefined
      }
      staff_contact_user: {
        Args: { _body: string; _subject: string; _user: string }
        Returns: string
      }
      staff_phone_remove: { Args: { _phone: string }; Returns: undefined }
      staff_phone_set: {
        Args: { _phone: string; _role: Database["public"]["Enums"]["app_role"] }
        Returns: undefined
      }
      staff_phones_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          added_at: string
          last_sign_in_at: string
          locked: boolean
          name: string
          phone: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }[]
      }
      subscription_change: {
        Args: {
          _action: string
          _ends_at: string
          _id: string
          _reason: string
        }
        Returns: undefined
      }
      subscription_from_contract: {
        Args: {
          _amount: number
          _contract: string
          _free: number
          _office: string
          _paid: number
          _plan: string
          _starts: string
        }
        Returns: string
      }
      subscription_is_active: {
        Args: {
          _ends: string
          _lifecycle: string
          _now: string
          _starts: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "office" | "client" | "super_admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "office", "client", "super_admin"],
    },
  },
} as const
