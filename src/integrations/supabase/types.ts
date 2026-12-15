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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      brands: {
        Row: {
          commission_rate: number
          contact_email: string | null
          created_at: string
          currency: string
          id: string
          max_order_amount: number | null
          name: string
          status: string
          webhook_secret: string
          website_url: string
        }
        Insert: {
          commission_rate?: number
          contact_email?: string | null
          created_at?: string
          currency?: string
          id?: string
          max_order_amount?: number | null
          name: string
          status?: string
          webhook_secret?: string
          website_url: string
        }
        Update: {
          commission_rate?: number
          contact_email?: string | null
          created_at?: string
          currency?: string
          id?: string
          max_order_amount?: number | null
          name?: string
          status?: string
          webhook_secret?: string
          website_url?: string
        }
        Relationships: []
      }
      clicks: {
        Row: {
          clicked_at: string | null
          cookie_id: string | null
          counted: boolean
          not_counted_reason: string | null
          creator_username: string
          id: string
          ip_address: string | null
          is_self_click: boolean
          post_id: string | null
          product_id: string | null
          user_agent: string | null
        }
        Insert: {
          clicked_at?: string | null
          cookie_id?: string | null
          counted?: boolean
          not_counted_reason?: string | null
          creator_username: string
          id?: string
          ip_address?: string | null
          is_self_click?: boolean
          post_id?: string | null
          product_id?: string | null
          user_agent?: string | null
        }
        Update: {
          clicked_at?: string | null
          cookie_id?: string | null
          counted?: boolean
          not_counted_reason?: string | null
          creator_username?: string
          id?: string
          ip_address?: string | null
          is_self_click?: boolean
          post_id?: string | null
          product_id?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clicks_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clicks_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      collection_items: {
        Row: { collection_id: string; created_at: string; post_id: string }
        Insert: { collection_id: string; created_at?: string; post_id: string }
        Update: { collection_id?: string; created_at?: string; post_id?: string }
        Relationships: [
          { foreignKeyName: "collection_items_collection_id_fkey"; columns: ["collection_id"]; isOneToOne: false; referencedRelation: "collections"; referencedColumns: ["id"] },
          { foreignKeyName: "collection_items_post_id_fkey"; columns: ["post_id"]; isOneToOne: false; referencedRelation: "posts"; referencedColumns: ["id"] },
        ]
      }
      collections: {
        Row: { created_at: string; id: string; name: string; user_id: string }
        Insert: { created_at?: string; id?: string; name: string; user_id: string }
        Update: { created_at?: string; id?: string; name?: string; user_id?: string }
        Relationships: []
      }
      creators: {
        Row: {
          banner_image: string | null
          bio: string | null
          created_at: string | null
          founder_at: string | null
          founder_rank: number | null
          referred_by: string | null
          id: string
          is_admin: boolean
          last_known_ip: string | null
          profile_image: string | null
          instagram_url: string | null
          interests: string[]
          styles: string[]
          tiktok_url: string | null
          username: string
        }
        Insert: {
          banner_image?: string | null
          bio?: string | null
          created_at?: string | null
          id: string
          is_admin?: boolean
          last_known_ip?: string | null
          profile_image?: string | null
          instagram_url?: string | null
          interests?: string[]
          styles?: string[]
          tiktok_url?: string | null
          username: string
        }
        Update: {
          banner_image?: string | null
          bio?: string | null
          created_at?: string | null
          id?: string
          is_admin?: boolean
          last_known_ip?: string | null
          profile_image?: string | null
          instagram_url?: string | null
          interests?: string[]
          styles?: string[]
          tiktok_url?: string | null
          username?: string
        }
        Relationships: []
      }
      notifications: {
        Row: { actor_id: string | null; count: number | null; created_at: string; id: string; post_id: string | null; read_at: string | null; type: string; user_id: string }
        Insert: { actor_id?: string | null; count?: number | null; created_at?: string; id?: string; post_id?: string | null; read_at?: string | null; type: string; user_id: string }
        Update: { actor_id?: string | null; count?: number | null; created_at?: string; id?: string; post_id?: string | null; read_at?: string | null; type?: string; user_id?: string }
        Relationships: [
          { foreignKeyName: "notifications_post_id_fkey"; columns: ["post_id"]; isOneToOne: false; referencedRelation: "posts"; referencedColumns: ["id"] },
        ]
      }
      posts: {
        Row: {
          hidden_at: string | null
          hidden_reason: string | null
          cover_image: string | null
          created_at: string | null
          creator_id: string
          creator_username: string
          id: string
          styles: string[]
          tags: string[]
          visual_tags: string[]
          visual_tags_rejected: string[]
          pinned_at: string | null
          cover_color: string | null
          cover_h: number | null
          cover_thumb: string | null
          cover_w: number | null
          topic_check: string | null
          tiktok_url: string | null
          title: string
          views: number
        }
        Insert: {
          hidden_at?: string | null
          hidden_reason?: string | null
          cover_image?: string | null
          created_at?: string | null
          creator_id: string
          creator_username: string
          id?: string
          styles?: string[]
          tags?: string[]
          visual_tags?: string[]
          visual_tags_rejected?: string[]
          pinned_at?: string | null
          cover_color?: string | null
          cover_h?: number | null
          cover_thumb?: string | null
          cover_w?: number | null
          topic_check?: string | null
          tiktok_url?: string | null
          title: string
          views?: number
        }
        Update: {
          hidden_at?: string | null
          hidden_reason?: string | null
          cover_image?: string | null
          created_at?: string | null
          creator_id?: string
          creator_username?: string
          id?: string
          styles?: string[]
          tags?: string[]
          visual_tags?: string[]
          visual_tags_rejected?: string[]
          pinned_at?: string | null
          cover_color?: string | null
          cover_h?: number | null
          cover_thumb?: string | null
          cover_w?: number | null
          topic_check?: string | null
          tiktok_url?: string | null
          title?: string
          views?: number
        }
        Relationships: [
          {
            foreignKeyName: "posts_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "creators"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "creators_public"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          affiliate_link: string | null
          description: string | null
          stock_checked_at: string | null
          stock_manual: boolean
          stock_status: string | null
          brand: string | null
          brand_id: string | null
          id: string
          image_url: string | null
          name: string
          pos_x: number | null
          pos_y: number | null
          position: number | null
          post_id: string
          price: string | null
        }
        Insert: {
          affiliate_link?: string | null
          description?: string | null
          stock_checked_at?: string | null
          stock_manual?: boolean
          stock_status?: string | null
          brand?: string | null
          brand_id?: string | null
          id?: string
          image_url?: string | null
          name: string
          pos_x?: number | null
          pos_y?: number | null
          position?: number | null
          post_id: string
          price?: string | null
        }
        Update: {
          affiliate_link?: string | null
          description?: string | null
          stock_checked_at?: string | null
          stock_manual?: boolean
          stock_status?: string | null
          brand?: string | null
          brand_id?: string | null
          id?: string
          image_url?: string | null
          name?: string
          pos_x?: number | null
          pos_y?: number | null
          position?: number | null
          post_id?: string
          price?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brand_signal_stats"
            referencedColumns: ["brand_id"]
          },
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string
          creator_id: string
          follower_id: string
        }
        Insert: {
          created_at?: string
          creator_id: string
          follower_id: string
        }
        Update: {
          created_at?: string
          creator_id?: string
          follower_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "creators"
            referencedColumns: ["id"]
          },
        ]
      }
      saves: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saves_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          brand_id: string | null
          click_id: string | null
          commission_amount: number
          creator_share: number | null
          currency: string
          detected_at: string
          flag_reason: string | null
          id: string
          order_amount: number
          order_reference: string | null
          product_id: string
          status: string
        }
        Insert: {
          brand_id?: string | null
          click_id?: string | null
          commission_amount: number
          creator_share?: number | null
          currency?: string
          detected_at?: string
          flag_reason?: string | null
          id?: string
          order_amount: number
          order_reference?: string | null
          product_id: string
          status?: string
        }
        Update: {
          brand_id?: string | null
          click_id?: string | null
          commission_amount?: number
          creator_share?: number | null
          currency?: string
          detected_at?: string
          flag_reason?: string | null
          id?: string
          order_amount?: number
          order_reference?: string | null
          product_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brand_signal_stats"
            referencedColumns: ["brand_id"]
          },
          {
            foreignKeyName: "sales_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_click_id_fkey"
            columns: ["click_id"]
            isOneToOne: false
            referencedRelation: "clicks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      brand_signal_stats: {
        Row: {
          brand_id: string | null
          last_sale_at: string | null
          total_clicks: number | null
          total_sales: number | null
        }
        Relationships: []
      }
      brands_public: {
        Row: {
          currency: string | null
          id: string | null
          name: string | null
          status: string | null
          website_url: string | null
        }
        Insert: {
          currency?: string | null
          id?: string | null
          name?: string | null
          status?: string | null
          website_url?: string | null
        }
        Update: {
          currency?: string | null
          id?: string | null
          name?: string | null
          status?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
      creators_public: {
        Row: {
          banner_image: string | null
          founder_rank: number | null
          bio: string | null
          created_at: string | null
          id: string | null
          profile_image: string | null
          instagram_url: string | null
          styles: string[] | null
          tiktok_url: string | null
          username: string | null
        }
        Insert: {
          banner_image?: string | null
          bio?: string | null
          created_at?: string | null
          id?: string | null
          profile_image?: string | null
          instagram_url?: string | null
          styles?: string[] | null
          tiktok_url?: string | null
          username?: string | null
        }
        Update: {
          banner_image?: string | null
          bio?: string | null
          created_at?: string | null
          id?: string | null
          profile_image?: string | null
          instagram_url?: string | null
          styles?: string[] | null
          tiktok_url?: string | null
          username?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      increment_post_views: { Args: { p_id: string }; Returns: undefined }
      is_valid_style_list: { Args: { s: string[] }; Returns: boolean }
      post_like_counts: {
        Args: { p_ids: string[] }
        Returns: { likes: number; post_id: string }[]
      }
      trending_posts: {
        Args: { p_days?: number; p_limit?: number }
        Returns: { likes: number; post_id: string }[]
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
