export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '14.18';
  };
  public: {
    Tables: {
      fixtures: {
        Row: {
          away_crest: string | null;
          away_score: number | null;
          away_short: string | null;
          away_team: string;
          competition: string | null;
          external_id: string;
          gameweek: number;
          home_crest: string | null;
          home_score: number | null;
          home_short: string | null;
          home_team: string;
          id: string;
          kickoff_at: string;
          season: string | null;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          away_crest?: string | null;
          away_score?: number | null;
          away_short?: string | null;
          away_team: string;
          competition?: string | null;
          external_id: string;
          gameweek: number;
          home_crest?: string | null;
          home_score?: number | null;
          home_short?: string | null;
          home_team: string;
          id?: string;
          kickoff_at: string;
          season?: string | null;
          status?: string;
        };
        Update: {
          away_crest?: string | null;
          away_score?: number | null;
          away_short?: string | null;
          away_team?: string;
          competition?: string | null;
          external_id?: string;
          gameweek?: number;
          home_crest?: string | null;
          home_score?: number | null;
          home_short?: string | null;
          home_team?: string;
          id?: string;
          kickoff_at?: string;
          season?: string | null;
          status?: string;
        };
        Relationships: [];
      };
      fixtures_backup_20261202: {
        Row: {
          away_crest: string | null;
          away_score: number | null;
          away_short: string | null;
          away_team: string | null;
          competition: string | null;
          external_id: string | null;
          gameweek: number | null;
          home_crest: string | null;
          home_score: number | null;
          home_short: string | null;
          home_team: string | null;
          id: string | null;
          kickoff_at: string | null;
          season: string | null;
          status: string | null;
        };
        ComputedFields: never;
        Insert: {
          away_crest?: string | null;
          away_score?: number | null;
          away_short?: string | null;
          away_team?: string | null;
          competition?: string | null;
          external_id?: string | null;
          gameweek?: number | null;
          home_crest?: string | null;
          home_score?: number | null;
          home_short?: string | null;
          home_team?: string | null;
          id?: string | null;
          kickoff_at?: string | null;
          season?: string | null;
          status?: string | null;
        };
        Update: {
          away_crest?: string | null;
          away_score?: number | null;
          away_short?: string | null;
          away_team?: string | null;
          competition?: string | null;
          external_id?: string | null;
          gameweek?: number | null;
          home_crest?: string | null;
          home_score?: number | null;
          home_short?: string | null;
          home_team?: string | null;
          id?: string | null;
          kickoff_at?: string | null;
          season?: string | null;
          status?: string | null;
        };
        Relationships: [];
      };
      league_join_attempts: {
        Row: {
          attempted_at: string;
          id: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          attempted_at?: string;
          id?: never;
          user_id: string;
        };
        Update: {
          attempted_at?: string;
          id?: never;
          user_id?: string;
        };
        Relationships: [];
      };
      league_members: {
        Row: {
          joined_at: string;
          league_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          joined_at?: string;
          league_id: string;
          user_id: string;
        };
        Update: {
          joined_at?: string;
          league_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'league_members_league_id_fkey';
            columns: ['league_id'];
            isOneToOne: false;
            referencedRelation: 'leagues';
            referencedColumns: ['id'];
          },
        ];
      };
      leagues: {
        Row: {
          created_at: string;
          id: string;
          join_code: string;
          name: string;
          owner_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          join_code: string;
          name: string;
          owner_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          join_code?: string;
          name?: string;
          owner_id?: string;
        };
        Relationships: [];
      };
      notification_log: {
        Row: {
          dedupe_key: string;
          id: string;
          kind: string;
          sent_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          dedupe_key: string;
          id?: string;
          kind: string;
          sent_at?: string;
          user_id: string;
        };
        Update: {
          dedupe_key?: string;
          id?: string;
          kind?: string;
          sent_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      predictions: {
        Row: {
          away_pred: number;
          created_at: string;
          fixture_id: string;
          home_pred: number;
          id: string;
          points: number | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          away_pred: number;
          created_at?: string;
          fixture_id: string;
          home_pred: number;
          id?: string;
          points?: number | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          away_pred?: number;
          created_at?: string;
          fixture_id?: string;
          home_pred?: number;
          id?: string;
          points?: number | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'predictions_fixture_id_fkey';
            columns: ['fixture_id'];
            isOneToOne: false;
            referencedRelation: 'fixtures';
            referencedColumns: ['id'];
          },
        ];
      };
      predictions_backup_20261202: {
        Row: {
          away_pred: number | null;
          created_at: string | null;
          fixture_id: string | null;
          home_pred: number | null;
          id: string | null;
          points: number | null;
          updated_at: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          away_pred?: number | null;
          created_at?: string | null;
          fixture_id?: string | null;
          home_pred?: number | null;
          id?: string | null;
          points?: number | null;
          updated_at?: string | null;
          user_id?: string | null;
        };
        Update: {
          away_pred?: number | null;
          created_at?: string | null;
          fixture_id?: string | null;
          home_pred?: number | null;
          id?: string | null;
          points?: number | null;
          updated_at?: string | null;
          user_id?: string | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          id: string;
          username: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id: string;
          username: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          username?: string;
        };
        Relationships: [];
      };
      push_tokens: {
        Row: {
          created_at: string;
          expo_push_token: string;
          id: string;
          platform: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          expo_push_token: string;
          id?: string;
          platform: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          expo_push_token?: string;
          id?: string;
          platform?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      rank_snapshots: {
        Row: {
          captured_at: string;
          rank: number;
          scope: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          captured_at?: string;
          rank: number;
          scope: string;
          user_id: string;
        };
        Update: {
          captured_at?: string;
          rank?: number;
          scope?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      create_league: {
        Args: { p_name: string };
        Returns: {
          id: string;
          join_code: string;
          name: string;
        }[];
      };
      current_gameweek: { Args: Record<PropertyKey, never>; Returns: number };
      delete_own_account: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      fixture_pick_split: {
        Args: { p_fixture: string };
        Returns: {
          away_picks: number;
          draw_picks: number;
          home_picks: number;
          total_picks: number;
        }[];
      };
      generate_join_code: { Args: Record<PropertyKey, never>; Returns: string };
      import_fixtures: {
        Args: {
          p_competition: string;
          p_fixtures: Json;
          p_season: string;
          p_seen_external_ids: string[];
        };
        Returns: Json;
      };
      is_league_member: { Args: { p_league: string }; Returns: boolean };
      is_league_owner: { Args: { p_league: string }; Returns: boolean };
      join_league: {
        Args: { p_code: string };
        Returns: {
          already_member: boolean;
          id: string;
          join_code: string;
          name: string;
        }[];
      };
      leaderboard: {
        Args: { p_gameweek?: number };
        Returns: {
          exact_scores: number;
          is_me: boolean;
          rank: number;
          total_points: number;
          username: string;
        }[];
      };
      league_leaderboard: {
        Args: { p_gameweek?: number; p_league: string };
        Returns: {
          exact_scores: number;
          is_me: boolean;
          rank: number;
          total_points: number;
          username: string;
        }[];
      };
      league_roster: {
        Args: { p_league: string };
        Returns: {
          is_me: boolean;
          is_owner: boolean;
          joined_at: string;
          user_id: string;
          username: string;
        }[];
      };
      leave_league: { Args: { p_league: string }; Returns: undefined };
      my_leagues: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          id: string;
          is_owner: boolean;
          join_code: string;
          member_count: number;
          name: string;
        }[];
      };
      register_push_token: {
        Args: { p_platform: string; p_token: string };
        Returns: undefined;
      };
      remove_league_member: {
        Args: { p_league: string; p_member: string };
        Returns: undefined;
      };
      save_prediction: {
        Args: { p_away_pred: number; p_fixture: string; p_home_pred: number };
        Returns: undefined;
      };
      score_fixtures: { Args: Record<PropertyKey, never>; Returns: number };
      score_fixtures_for: { Args: { p_fixture_ids: string[] }; Returns: number };
      server_now: { Args: Record<PropertyKey, never>; Returns: string };
      unregister_push_token: { Args: { p_token: string }; Returns: undefined };
      username_available: { Args: { candidate: string }; Returns: boolean };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
