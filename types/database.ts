export type AppRole = "buyer" | "seller" | "delivery" | "admin";

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        {
          id: string;
          email: string | null;
          display_name: string;
          phone: string | null;
          avatar_url: string | null;
          role: AppRole;
          created_at: string;
          updated_at: string;
        },
        {
          id: string;
          email?: string | null;
          display_name?: string;
          phone?: string | null;
          avatar_url?: string | null;
          role?: AppRole;
          created_at?: string;
          updated_at?: string;
        },
        {
          email?: string | null;
          display_name?: string;
          phone?: string | null;
          avatar_url?: string | null;
          role?: AppRole;
          updated_at?: string;
        }
      >;
      user_roles: Table<
        {
          user_id: string;
          role: AppRole;
          created_at: string;
        },
        {
          user_id: string;
          role: AppRole;
          created_at?: string;
        },
        {
          role?: AppRole;
        }
      >;
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: {
      app_role: AppRole;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
