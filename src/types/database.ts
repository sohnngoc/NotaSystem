export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      appointments: {
        Row: {
          branch_id: string | null;
          created_at: string;
          created_by: string | null;
          customer_id: string | null;
          customer_name: string | null;
          customer_phone: string | null;
          dossier_id: string | null;
          id: string;
          note: string | null;
          organization_id: string;
          scheduled_at: string;
          service_type_id: string | null;
          status: string;
          updated_at: string;
        };
        Insert: {
          branch_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          customer_id?: string | null;
          customer_name?: string | null;
          customer_phone?: string | null;
          dossier_id?: string | null;
          id?: string;
          note?: string | null;
          organization_id: string;
          scheduled_at: string;
          service_type_id?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          branch_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          customer_id?: string | null;
          customer_name?: string | null;
          customer_phone?: string | null;
          dossier_id?: string | null;
          id?: string;
          note?: string | null;
          organization_id?: string;
          scheduled_at?: string;
          service_type_id?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_appointments_branch';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_appointments_created_by';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_appointments_customer';
            columns: ['customer_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_appointments_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'dossiers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_appointments_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_legal_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_appointments_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_transaction_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_appointments_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_appointments_service_type';
            columns: ['service_type_id'];
            isOneToOne: false;
            referencedRelation: 'service_types';
            referencedColumns: ['id'];
          },
        ];
      };
      assets: {
        Row: {
          asset_type: string;
          created_at: string;
          created_by: string | null;
          display_name: string;
          id: string;
          metadata: Json;
          organization_id: string;
          search_text: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          asset_type: string;
          created_at?: string;
          created_by?: string | null;
          display_name: string;
          id?: string;
          metadata?: Json;
          organization_id: string;
          search_text?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          asset_type?: string;
          created_at?: string;
          created_by?: string | null;
          display_name?: string;
          id?: string;
          metadata?: Json;
          organization_id?: string;
          search_text?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_assets_created_by';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_assets_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_assets_updated_by';
            columns: ['updated_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          after_data: Json | null;
          before_data: Json | null;
          branch_id: string | null;
          created_at: string;
          entity_id: string | null;
          entity_type: string;
          id: string;
          metadata: Json;
          organization_id: string;
          reason: string | null;
        };
        Insert: {
          action: string;
          actor_id?: string | null;
          after_data?: Json | null;
          before_data?: Json | null;
          branch_id?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type: string;
          id?: string;
          metadata?: Json;
          organization_id: string;
          reason?: string | null;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          after_data?: Json | null;
          before_data?: Json | null;
          branch_id?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string;
          id?: string;
          metadata?: Json;
          organization_id?: string;
          reason?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_audit_logs_actor';
            columns: ['actor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_audit_logs_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      branches: {
        Row: {
          address: string | null;
          code: string;
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          organization_id: string;
          phone: string | null;
          updated_at: string;
        };
        Insert: {
          address?: string | null;
          code: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          organization_id: string;
          phone?: string | null;
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          code?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          organization_id?: string;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_branches_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      comments: {
        Row: {
          author_id: string;
          content: string;
          created_at: string;
          dossier_id: string;
          id: string;
          updated_at: string;
        };
        Insert: {
          author_id: string;
          content: string;
          created_at?: string;
          dossier_id: string;
          id?: string;
          updated_at?: string;
        };
        Update: {
          author_id?: string;
          content?: string;
          created_at?: string;
          dossier_id?: string;
          id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_comments_author';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_comments_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'dossiers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_comments_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_legal_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_comments_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_transaction_register';
            referencedColumns: ['dossier_id'];
          },
        ];
      };
      contract_template_versions: {
        Row: {
          content: Json;
          created_at: string;
          id: string;
          published_at: string | null;
          published_by: string | null;
          status: string;
          template_id: string;
          version_number: number;
        };
        Insert: {
          content: Json;
          created_at?: string;
          id?: string;
          published_at?: string | null;
          published_by?: string | null;
          status?: string;
          template_id: string;
          version_number: number;
        };
        Update: {
          content?: Json;
          created_at?: string;
          id?: string;
          published_at?: string | null;
          published_by?: string | null;
          status?: string;
          template_id?: string;
          version_number?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_ctv_published_by';
            columns: ['published_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_ctv_template';
            columns: ['template_id'];
            isOneToOne: false;
            referencedRelation: 'contract_templates';
            referencedColumns: ['id'];
          },
        ];
      };
      contract_templates: {
        Row: {
          contract_type_id: string;
          created_at: string;
          description: string | null;
          id: string;
          is_active: boolean;
          name: string;
          organization_id: string;
          updated_at: string;
        };
        Insert: {
          contract_type_id: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          organization_id: string;
          updated_at?: string;
        };
        Update: {
          contract_type_id?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          organization_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_contract_templates_contract_type';
            columns: ['contract_type_id'];
            isOneToOne: false;
            referencedRelation: 'contract_types';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_contract_templates_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      contract_types: {
        Row: {
          code: string;
          created_at: string;
          data_source: string | null;
          id: string;
          is_active: boolean;
          is_verified: boolean;
          name: string;
          organization_id: string;
          requires_asset: boolean;
          short_name: string | null;
          sort_order: number;
        };
        Insert: {
          code: string;
          created_at?: string;
          data_source?: string | null;
          id?: string;
          is_active?: boolean;
          is_verified?: boolean;
          name: string;
          organization_id: string;
          requires_asset?: boolean;
          short_name?: string | null;
          sort_order?: number;
        };
        Update: {
          code?: string;
          created_at?: string;
          data_source?: string | null;
          id?: string;
          is_active?: boolean;
          is_verified?: boolean;
          name?: string;
          organization_id?: string;
          requires_asset?: boolean;
          short_name?: string | null;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_contract_types_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      customer_document_files: {
        Row: {
          created_at: string;
          customer_document_id: string;
          file_id: string;
          id: string;
        };
        Insert: {
          created_at?: string;
          customer_document_id: string;
          file_id: string;
          id?: string;
        };
        Update: {
          created_at?: string;
          customer_document_id?: string;
          file_id?: string;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_cdf_customer_document';
            columns: ['customer_document_id'];
            isOneToOne: false;
            referencedRelation: 'customer_documents';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_cdf_file';
            columns: ['file_id'];
            isOneToOne: false;
            referencedRelation: 'files';
            referencedColumns: ['id'];
          },
        ];
      };
      customer_documents: {
        Row: {
          created_at: string;
          customer_id: string;
          document_no: string;
          document_type: string;
          expiry_date: string | null;
          id: string;
          is_primary: boolean;
          issued_by: string | null;
          issued_date: string | null;
        };
        Insert: {
          created_at?: string;
          customer_id: string;
          document_no: string;
          document_type: string;
          expiry_date?: string | null;
          id?: string;
          is_primary?: boolean;
          issued_by?: string | null;
          issued_date?: string | null;
        };
        Update: {
          created_at?: string;
          customer_id?: string;
          document_no?: string;
          document_type?: string;
          expiry_date?: string | null;
          id?: string;
          is_primary?: boolean;
          issued_by?: string | null;
          issued_date?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_customer_documents_customer';
            columns: ['customer_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id'];
          },
        ];
      };
      customers: {
        Row: {
          address: string | null;
          created_at: string;
          created_by: string | null;
          customer_type: string;
          date_of_birth: string | null;
          email: string | null;
          full_name: string;
          gender: string | null;
          id: string;
          note: string | null;
          organization_id: string;
          phone: string | null;
          search_normalized: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          address?: string | null;
          created_at?: string;
          created_by?: string | null;
          customer_type?: string;
          date_of_birth?: string | null;
          email?: string | null;
          full_name: string;
          gender?: string | null;
          id?: string;
          note?: string | null;
          organization_id: string;
          phone?: string | null;
          search_normalized?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          address?: string | null;
          created_at?: string;
          created_by?: string | null;
          customer_type?: string;
          date_of_birth?: string | null;
          email?: string | null;
          full_name?: string;
          gender?: string | null;
          id?: string;
          note?: string | null;
          organization_id?: string;
          phone?: string | null;
          search_normalized?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_customers_created_by';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_customers_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_customers_updated_by';
            columns: ['updated_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      document_requirements: {
        Row: {
          code: string;
          contract_type_id: string | null;
          description: string | null;
          id: string;
          is_active: boolean;
          is_required: boolean;
          name: string;
          organization_id: string;
          service_type_id: string | null;
          sort_order: number;
        };
        Insert: {
          code: string;
          contract_type_id?: string | null;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          is_required?: boolean;
          name: string;
          organization_id: string;
          service_type_id?: string | null;
          sort_order?: number;
        };
        Update: {
          code?: string;
          contract_type_id?: string | null;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          is_required?: boolean;
          name?: string;
          organization_id?: string;
          service_type_id?: string | null;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_document_requirements_contract_type';
            columns: ['contract_type_id'];
            isOneToOne: false;
            referencedRelation: 'contract_types';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_document_requirements_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_document_requirements_service_type';
            columns: ['service_type_id'];
            isOneToOne: false;
            referencedRelation: 'service_types';
            referencedColumns: ['id'];
          },
        ];
      };
      dossier_assets: {
        Row: {
          asset_id: string;
          dossier_id: string;
          role_description: string | null;
          sort_order: number;
        };
        Insert: {
          asset_id: string;
          dossier_id: string;
          role_description?: string | null;
          sort_order?: number;
        };
        Update: {
          asset_id?: string;
          dossier_id?: string;
          role_description?: string | null;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_dossier_assets_asset';
            columns: ['asset_id'];
            isOneToOne: false;
            referencedRelation: 'assets';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossier_assets_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'dossiers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossier_assets_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_legal_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_dossier_assets_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_transaction_register';
            referencedColumns: ['dossier_id'];
          },
        ];
      };
      dossier_contracts: {
        Row: {
          contract_content: Json;
          created_at: string;
          dossier_id: string;
          id: string;
          sort_order: number;
          template_version_id: string | null;
          updated_at: string;
          witness_clause_id: string | null;
          witness_clause_snapshot: string | null;
        };
        Insert: {
          contract_content?: Json;
          created_at?: string;
          dossier_id: string;
          id?: string;
          sort_order?: number;
          template_version_id?: string | null;
          updated_at?: string;
          witness_clause_id?: string | null;
          witness_clause_snapshot?: string | null;
        };
        Update: {
          contract_content?: Json;
          created_at?: string;
          dossier_id?: string;
          id?: string;
          sort_order?: number;
          template_version_id?: string | null;
          updated_at?: string;
          witness_clause_id?: string | null;
          witness_clause_snapshot?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_dc_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'dossiers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dc_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_legal_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_dc_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_transaction_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_dc_template_version';
            columns: ['template_version_id'];
            isOneToOne: false;
            referencedRelation: 'contract_template_versions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dc_witness_clause';
            columns: ['witness_clause_id'];
            isOneToOne: false;
            referencedRelation: 'witness_clause_templates';
            referencedColumns: ['id'];
          },
        ];
      };
      dossier_document_checklist: {
        Row: {
          dossier_id: string;
          id: string;
          note: string | null;
          received: boolean;
          received_at: string | null;
          requirement_id: string;
          verified: boolean;
          verified_at: string | null;
          verified_by: string | null;
        };
        Insert: {
          dossier_id: string;
          id?: string;
          note?: string | null;
          received?: boolean;
          received_at?: string | null;
          requirement_id: string;
          verified?: boolean;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Update: {
          dossier_id?: string;
          id?: string;
          note?: string | null;
          received?: boolean;
          received_at?: string | null;
          requirement_id?: string;
          verified?: boolean;
          verified_at?: string | null;
          verified_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_ddc_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'dossiers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_ddc_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_legal_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_ddc_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_transaction_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_ddc_requirement';
            columns: ['requirement_id'];
            isOneToOne: false;
            referencedRelation: 'document_requirements';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_ddc_verified_by';
            columns: ['verified_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      dossier_fee_items: {
        Row: {
          created_at: string;
          created_by: string | null;
          description: string;
          dossier_id: string;
          fee_catalog_id: string | null;
          fee_type: string;
          id: string;
          quantity: number;
          total_amount: number | null;
          unit_amount: number;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          description: string;
          dossier_id: string;
          fee_catalog_id?: string | null;
          fee_type?: string;
          id?: string;
          quantity?: number;
          total_amount?: number | null;
          unit_amount: number;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          description?: string;
          dossier_id?: string;
          fee_catalog_id?: string | null;
          fee_type?: string;
          id?: string;
          quantity?: number;
          total_amount?: number | null;
          unit_amount?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_dossier_fee_items_created_by';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossier_fee_items_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'dossiers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossier_fee_items_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_legal_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_dossier_fee_items_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_transaction_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_dossier_fee_items_fee_catalog';
            columns: ['fee_catalog_id'];
            isOneToOne: false;
            referencedRelation: 'fee_catalog';
            referencedColumns: ['id'];
          },
        ];
      };
      dossier_files: {
        Row: {
          created_at: string;
          dossier_id: string;
          file_category: string;
          file_id: string;
          id: string;
          sort_order: number;
        };
        Insert: {
          created_at?: string;
          dossier_id: string;
          file_category: string;
          file_id: string;
          id?: string;
          sort_order?: number;
        };
        Update: {
          created_at?: string;
          dossier_id?: string;
          file_category?: string;
          file_id?: string;
          id?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_dossier_files_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'dossiers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossier_files_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_legal_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_dossier_files_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_transaction_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_dossier_files_file';
            columns: ['file_id'];
            isOneToOne: false;
            referencedRelation: 'files';
            referencedColumns: ['id'];
          },
        ];
      };
      dossier_parties: {
        Row: {
          created_at: string;
          customer_id: string;
          dossier_id: string;
          id: string;
          metadata: Json;
          party_role_id: string;
          sort_order: number;
        };
        Insert: {
          created_at?: string;
          customer_id: string;
          dossier_id: string;
          id?: string;
          metadata?: Json;
          party_role_id: string;
          sort_order?: number;
        };
        Update: {
          created_at?: string;
          customer_id?: string;
          dossier_id?: string;
          id?: string;
          metadata?: Json;
          party_role_id?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_dossier_parties_customer';
            columns: ['customer_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossier_parties_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'dossiers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossier_parties_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_legal_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_dossier_parties_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_transaction_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_dossier_parties_role';
            columns: ['party_role_id'];
            isOneToOne: false;
            referencedRelation: 'party_roles';
            referencedColumns: ['id'];
          },
        ];
      };
      dossier_step_history: {
        Row: {
          actor_id: string | null;
          created_at: string;
          dossier_id: string;
          from_status: string | null;
          id: string;
          metadata: Json;
          reason: string | null;
          to_status: string;
        };
        Insert: {
          actor_id?: string | null;
          created_at?: string;
          dossier_id: string;
          from_status?: string | null;
          id?: string;
          metadata?: Json;
          reason?: string | null;
          to_status: string;
        };
        Update: {
          actor_id?: string | null;
          created_at?: string;
          dossier_id?: string;
          from_status?: string | null;
          id?: string;
          metadata?: Json;
          reason?: string | null;
          to_status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_dsh_actor';
            columns: ['actor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dsh_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'dossiers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dsh_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_legal_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_dsh_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_transaction_register';
            referencedColumns: ['dossier_id'];
          },
        ];
      };
      dossiers: {
        Row: {
          archive_status: string;
          branch_id: string | null;
          completed_at: string | null;
          contract_type_id: string | null;
          created_at: string;
          created_by: string | null;
          current_step_code: string | null;
          dossier_code: string;
          due_at: string | null;
          id: string;
          issued_at: string | null;
          next_action: string | null;
          notary_id: string | null;
          organization_id: string;
          owner_id: string | null;
          payment_status: string;
          received_at: string;
          report_note: string | null;
          service_type_id: string;
          status: string;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          archive_status?: string;
          branch_id?: string | null;
          completed_at?: string | null;
          contract_type_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          current_step_code?: string | null;
          dossier_code: string;
          due_at?: string | null;
          id?: string;
          issued_at?: string | null;
          next_action?: string | null;
          notary_id?: string | null;
          organization_id: string;
          owner_id?: string | null;
          payment_status?: string;
          received_at?: string;
          report_note?: string | null;
          service_type_id: string;
          status: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archive_status?: string;
          branch_id?: string | null;
          completed_at?: string | null;
          contract_type_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          current_step_code?: string | null;
          dossier_code?: string;
          due_at?: string | null;
          id?: string;
          issued_at?: string | null;
          next_action?: string | null;
          notary_id?: string | null;
          organization_id?: string;
          owner_id?: string | null;
          payment_status?: string;
          received_at?: string;
          report_note?: string | null;
          service_type_id?: string;
          status?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_dossiers_branch';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossiers_contract_type';
            columns: ['contract_type_id'];
            isOneToOne: false;
            referencedRelation: 'contract_types';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossiers_created_by';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossiers_notary';
            columns: ['notary_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossiers_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossiers_owner';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossiers_service_type';
            columns: ['service_type_id'];
            isOneToOne: false;
            referencedRelation: 'service_types';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossiers_updated_by';
            columns: ['updated_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      expense_categories: {
        Row: {
          code: string;
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          organization_id: string;
          parent_id: string | null;
          sort_order: number;
        };
        Insert: {
          code: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          organization_id: string;
          parent_id?: string | null;
          sort_order?: number;
        };
        Update: {
          code?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          organization_id?: string;
          parent_id?: string | null;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_expense_categories_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_expense_categories_parent';
            columns: ['parent_id'];
            isOneToOne: false;
            referencedRelation: 'expense_categories';
            referencedColumns: ['id'];
          },
        ];
      };
      expense_files: {
        Row: {
          created_at: string;
          expense_id: string;
          file_category: string;
          file_id: string;
          id: string;
        };
        Insert: {
          created_at?: string;
          expense_id: string;
          file_category?: string;
          file_id: string;
          id?: string;
        };
        Update: {
          created_at?: string;
          expense_id?: string;
          file_category?: string;
          file_id?: string;
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_expense_files_expense';
            columns: ['expense_id'];
            isOneToOne: false;
            referencedRelation: 'expenses';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_expense_files_file';
            columns: ['file_id'];
            isOneToOne: false;
            referencedRelation: 'files';
            referencedColumns: ['id'];
          },
        ];
      };
      expenses: {
        Row: {
          amount: number;
          branch_id: string | null;
          category_id: string;
          counterparty_id: string | null;
          created_at: string;
          created_by: string | null;
          description: string;
          expense_date: string;
          financial_account_id: string | null;
          id: string;
          note: string | null;
          organization_id: string;
          payment_method: string | null;
          reference_no: string | null;
          status: string;
          updated_at: string;
          void_reason: string | null;
          voided_at: string | null;
          voided_by: string | null;
        };
        Insert: {
          amount: number;
          branch_id?: string | null;
          category_id: string;
          counterparty_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          description: string;
          expense_date: string;
          financial_account_id?: string | null;
          id?: string;
          note?: string | null;
          organization_id: string;
          payment_method?: string | null;
          reference_no?: string | null;
          status?: string;
          updated_at?: string;
          void_reason?: string | null;
          voided_at?: string | null;
          voided_by?: string | null;
        };
        Update: {
          amount?: number;
          branch_id?: string | null;
          category_id?: string;
          counterparty_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string;
          expense_date?: string;
          financial_account_id?: string | null;
          id?: string;
          note?: string | null;
          organization_id?: string;
          payment_method?: string | null;
          reference_no?: string | null;
          status?: string;
          updated_at?: string;
          void_reason?: string | null;
          voided_at?: string | null;
          voided_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_expenses_branch';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_expenses_category';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'expense_categories';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_expenses_counterparty';
            columns: ['counterparty_id'];
            isOneToOne: false;
            referencedRelation: 'financial_counterparties';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_expenses_created_by';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_expenses_financial_account';
            columns: ['financial_account_id'];
            isOneToOne: false;
            referencedRelation: 'financial_accounts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_expenses_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_expenses_voided_by';
            columns: ['voided_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      fee_catalog: {
        Row: {
          code: string;
          created_at: string;
          default_amount: number | null;
          fee_type: string;
          id: string;
          is_active: boolean;
          name: string;
          organization_id: string;
        };
        Insert: {
          code: string;
          created_at?: string;
          default_amount?: number | null;
          fee_type?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          organization_id: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          default_amount?: number | null;
          fee_type?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          organization_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_fee_catalog_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      files: {
        Row: {
          checksum: string | null;
          id: string;
          mime_type: string | null;
          organization_id: string;
          original_name: string;
          size_bytes: number | null;
          storage_bucket: string;
          storage_path: string;
          uploaded_at: string;
          uploaded_by: string | null;
          version: number;
        };
        Insert: {
          checksum?: string | null;
          id?: string;
          mime_type?: string | null;
          organization_id: string;
          original_name: string;
          size_bytes?: number | null;
          storage_bucket: string;
          storage_path: string;
          uploaded_at?: string;
          uploaded_by?: string | null;
          version?: number;
        };
        Update: {
          checksum?: string | null;
          id?: string;
          mime_type?: string | null;
          organization_id?: string;
          original_name?: string;
          size_bytes?: number | null;
          storage_bucket?: string;
          storage_path?: string;
          uploaded_at?: string;
          uploaded_by?: string | null;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_files_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_files_uploaded_by';
            columns: ['uploaded_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      financial_accounts: {
        Row: {
          account_number: string | null;
          account_type: string;
          bank_name: string | null;
          branch_id: string | null;
          code: string;
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          organization_id: string;
          sort_order: number;
        };
        Insert: {
          account_number?: string | null;
          account_type: string;
          bank_name?: string | null;
          branch_id?: string | null;
          code: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          organization_id: string;
          sort_order?: number;
        };
        Update: {
          account_number?: string | null;
          account_type?: string;
          bank_name?: string | null;
          branch_id?: string | null;
          code?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          organization_id?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_financial_accounts_branch';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_financial_accounts_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      financial_counterparties: {
        Row: {
          code: string | null;
          counterparty_type: string;
          created_at: string;
          id: string;
          is_active: boolean;
          metadata: Json;
          name: string;
          organization_id: string;
        };
        Insert: {
          code?: string | null;
          counterparty_type?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          metadata?: Json;
          name: string;
          organization_id: string;
        };
        Update: {
          code?: string | null;
          counterparty_type?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          metadata?: Json;
          name?: string;
          organization_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_financial_counterparties_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      issued_numbers: {
        Row: {
          dossier_id: string;
          id: string;
          issued_at: string;
          issued_by: string;
          number_text: string;
          numeric_value: number;
          replaces_id: string | null;
          reset_key: string;
          sequence_id: string;
          status: string;
          void_reason: string | null;
          voided_at: string | null;
          voided_by: string | null;
        };
        Insert: {
          dossier_id: string;
          id?: string;
          issued_at?: string;
          issued_by: string;
          number_text: string;
          numeric_value: number;
          replaces_id?: string | null;
          reset_key: string;
          sequence_id: string;
          status?: string;
          void_reason?: string | null;
          voided_at?: string | null;
          voided_by?: string | null;
        };
        Update: {
          dossier_id?: string;
          id?: string;
          issued_at?: string;
          issued_by?: string;
          number_text?: string;
          numeric_value?: number;
          replaces_id?: string | null;
          reset_key?: string;
          sequence_id?: string;
          status?: string;
          void_reason?: string | null;
          voided_at?: string | null;
          voided_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_issued_numbers_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'dossiers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_issued_numbers_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_legal_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_issued_numbers_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_transaction_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_issued_numbers_issued_by';
            columns: ['issued_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_issued_numbers_replaces';
            columns: ['replaces_id'];
            isOneToOne: false;
            referencedRelation: 'issued_numbers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_issued_numbers_sequence';
            columns: ['sequence_id'];
            isOneToOne: false;
            referencedRelation: 'number_sequences';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_issued_numbers_voided_by';
            columns: ['voided_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      land_assets: {
        Row: {
          address: string | null;
          asset_id: string;
          certificate_book_no: string | null;
          certificate_no: string | null;
          issued_by: string | null;
          issued_date: string | null;
          land_area: string | null;
          land_use_purpose: string | null;
          land_use_term: string | null;
          map_sheet_no: string | null;
          parcel_no: string | null;
        };
        Insert: {
          address?: string | null;
          asset_id: string;
          certificate_book_no?: string | null;
          certificate_no?: string | null;
          issued_by?: string | null;
          issued_date?: string | null;
          land_area?: string | null;
          land_use_purpose?: string | null;
          land_use_term?: string | null;
          map_sheet_no?: string | null;
          parcel_no?: string | null;
        };
        Update: {
          address?: string | null;
          asset_id?: string;
          certificate_book_no?: string | null;
          certificate_no?: string | null;
          issued_by?: string | null;
          issued_date?: string | null;
          land_area?: string | null;
          land_use_purpose?: string | null;
          land_use_term?: string | null;
          map_sheet_no?: string | null;
          parcel_no?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_land_assets_asset';
            columns: ['asset_id'];
            isOneToOne: true;
            referencedRelation: 'assets';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          body: string | null;
          created_at: string;
          entity_id: string | null;
          entity_type: string | null;
          id: string;
          is_read: boolean;
          organization_id: string;
          read_at: string | null;
          recipient_id: string;
          title: string;
          type: string;
        };
        Insert: {
          body?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string | null;
          id?: string;
          is_read?: boolean;
          organization_id: string;
          read_at?: string | null;
          recipient_id: string;
          title: string;
          type: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string | null;
          id?: string;
          is_read?: boolean;
          organization_id?: string;
          read_at?: string | null;
          recipient_id?: string;
          title?: string;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_notifications_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_notifications_recipient';
            columns: ['recipient_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      number_sequences: {
        Row: {
          branch_id: string | null;
          code: string;
          created_at: string;
          current_reset_key: string;
          current_value: number;
          id: string;
          is_active: boolean;
          name: string;
          organization_id: string;
          pad_width: number;
          prefix: string;
          reset_rule: string;
          scope: Json;
          separator: string;
          suffix: string;
          updated_at: string;
        };
        Insert: {
          branch_id?: string | null;
          code: string;
          created_at?: string;
          current_reset_key?: string;
          current_value?: number;
          id?: string;
          is_active?: boolean;
          name: string;
          organization_id: string;
          pad_width?: number;
          prefix?: string;
          reset_rule?: string;
          scope?: Json;
          separator?: string;
          suffix?: string;
          updated_at?: string;
        };
        Update: {
          branch_id?: string | null;
          code?: string;
          created_at?: string;
          current_reset_key?: string;
          current_value?: number;
          id?: string;
          is_active?: boolean;
          name?: string;
          organization_id?: string;
          pad_width?: number;
          prefix?: string;
          reset_rule?: string;
          scope?: Json;
          separator?: string;
          suffix?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_number_sequences_branch';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_number_sequences_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      organizations: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          settings: Json;
          short_name: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          settings?: Json;
          short_name?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          settings?: Json;
          short_name?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      party_roles: {
        Row: {
          code: string;
          id: string;
          is_active: boolean;
          name: string;
          organization_id: string;
        };
        Insert: {
          code: string;
          id?: string;
          is_active?: boolean;
          name: string;
          organization_id: string;
        };
        Update: {
          code?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          organization_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_party_roles_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      payment_allocations: {
        Row: {
          allocated_amount: number;
          created_at: string;
          created_by: string | null;
          dossier_id: string;
          id: string;
          note: string | null;
          payment_id: string;
        };
        Insert: {
          allocated_amount: number;
          created_at?: string;
          created_by?: string | null;
          dossier_id: string;
          id?: string;
          note?: string | null;
          payment_id: string;
        };
        Update: {
          allocated_amount?: number;
          created_at?: string;
          created_by?: string | null;
          dossier_id?: string;
          id?: string;
          note?: string | null;
          payment_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_payment_allocations_created_by';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_payment_allocations_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'dossiers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_payment_allocations_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_legal_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_payment_allocations_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_transaction_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_payment_allocations_payment';
            columns: ['payment_id'];
            isOneToOne: false;
            referencedRelation: 'payments';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_payment_allocations_payment';
            columns: ['payment_id'];
            isOneToOne: false;
            referencedRelation: 'vw_payment_reconciliation';
            referencedColumns: ['payment_id'];
          },
        ];
      };
      payment_files: {
        Row: {
          created_at: string;
          file_category: string;
          file_id: string;
          id: string;
          payment_id: string;
        };
        Insert: {
          created_at?: string;
          file_category?: string;
          file_id: string;
          id?: string;
          payment_id: string;
        };
        Update: {
          created_at?: string;
          file_category?: string;
          file_id?: string;
          id?: string;
          payment_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_payment_files_file';
            columns: ['file_id'];
            isOneToOne: false;
            referencedRelation: 'files';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_payment_files_payment';
            columns: ['payment_id'];
            isOneToOne: false;
            referencedRelation: 'payments';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_payment_files_payment';
            columns: ['payment_id'];
            isOneToOne: false;
            referencedRelation: 'vw_payment_reconciliation';
            referencedColumns: ['payment_id'];
          },
        ];
      };
      payments: {
        Row: {
          amount: number;
          branch_id: string | null;
          created_at: string;
          created_by: string | null;
          financial_account_id: string | null;
          id: string;
          idempotency_key: string | null;
          method: string;
          note: string | null;
          organization_id: string;
          receipt_no: string | null;
          received_at: string;
          received_by: string;
          reference_no: string | null;
          status: string;
          updated_at: string;
          void_reason: string | null;
          voided_at: string | null;
          voided_by: string | null;
        };
        Insert: {
          amount: number;
          branch_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          financial_account_id?: string | null;
          id?: string;
          idempotency_key?: string | null;
          method: string;
          note?: string | null;
          organization_id: string;
          receipt_no?: string | null;
          received_at?: string;
          received_by: string;
          reference_no?: string | null;
          status?: string;
          updated_at?: string;
          void_reason?: string | null;
          voided_at?: string | null;
          voided_by?: string | null;
        };
        Update: {
          amount?: number;
          branch_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          financial_account_id?: string | null;
          id?: string;
          idempotency_key?: string | null;
          method?: string;
          note?: string | null;
          organization_id?: string;
          receipt_no?: string | null;
          received_at?: string;
          received_by?: string;
          reference_no?: string | null;
          status?: string;
          updated_at?: string;
          void_reason?: string | null;
          voided_at?: string | null;
          voided_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_payments_branch';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_payments_created_by';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_payments_financial_account';
            columns: ['financial_account_id'];
            isOneToOne: false;
            referencedRelation: 'financial_accounts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_payments_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_payments_received_by';
            columns: ['received_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_payments_voided_by';
            columns: ['voided_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      period_closings: {
        Row: {
          branch_id: string | null;
          closed_at: string;
          closed_by: string | null;
          id: string;
          organization_id: string;
          period_end: string;
          period_start: string;
          period_type: string;
          reopen_reason: string | null;
          reopened_at: string | null;
          reopened_by: string | null;
          source_hash: string | null;
          status: string;
          summary_json: Json;
        };
        Insert: {
          branch_id?: string | null;
          closed_at?: string;
          closed_by?: string | null;
          id?: string;
          organization_id: string;
          period_end: string;
          period_start: string;
          period_type: string;
          reopen_reason?: string | null;
          reopened_at?: string | null;
          reopened_by?: string | null;
          source_hash?: string | null;
          status?: string;
          summary_json?: Json;
        };
        Update: {
          branch_id?: string | null;
          closed_at?: string;
          closed_by?: string | null;
          id?: string;
          organization_id?: string;
          period_end?: string;
          period_start?: string;
          period_type?: string;
          reopen_reason?: string | null;
          reopened_at?: string | null;
          reopened_by?: string | null;
          source_hash?: string | null;
          status?: string;
          summary_json?: Json;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_period_closings_branch';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_period_closings_closed_by';
            columns: ['closed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_period_closings_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_period_closings_reopened_by';
            columns: ['reopened_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      permissions: {
        Row: {
          code: string;
          description: string | null;
          id: string;
          module: string;
          name: string;
        };
        Insert: {
          code: string;
          description?: string | null;
          id?: string;
          module: string;
          name: string;
        };
        Update: {
          code?: string;
          description?: string | null;
          id?: string;
          module?: string;
          name?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          branch_id: string | null;
          created_at: string;
          display_short_code: string | null;
          email: string | null;
          full_name: string;
          id: string;
          is_active: boolean;
          organization_id: string;
          phone: string | null;
          staff_code: string | null;
          updated_at: string;
        };
        Insert: {
          branch_id?: string | null;
          created_at?: string;
          display_short_code?: string | null;
          email?: string | null;
          full_name: string;
          id: string;
          is_active?: boolean;
          organization_id: string;
          phone?: string | null;
          staff_code?: string | null;
          updated_at?: string;
        };
        Update: {
          branch_id?: string | null;
          created_at?: string;
          display_short_code?: string | null;
          email?: string | null;
          full_name?: string;
          id?: string;
          is_active?: boolean;
          organization_id?: string;
          phone?: string | null;
          staff_code?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_profiles_branch';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_profiles_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      report_exports: {
        Row: {
          branch_id: string | null;
          created_at: string;
          error_message: string | null;
          filter_json: Json;
          format: string;
          generated_at: string | null;
          generated_by: string | null;
          id: string;
          organization_id: string;
          report_code: string;
          row_count: number | null;
          status: string;
          storage_path: string | null;
        };
        Insert: {
          branch_id?: string | null;
          created_at?: string;
          error_message?: string | null;
          filter_json?: Json;
          format: string;
          generated_at?: string | null;
          generated_by?: string | null;
          id?: string;
          organization_id: string;
          report_code: string;
          row_count?: number | null;
          status?: string;
          storage_path?: string | null;
        };
        Update: {
          branch_id?: string | null;
          created_at?: string;
          error_message?: string | null;
          filter_json?: Json;
          format?: string;
          generated_at?: string | null;
          generated_by?: string | null;
          id?: string;
          organization_id?: string;
          report_code?: string;
          row_count?: number | null;
          status?: string;
          storage_path?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_report_exports_branch';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_report_exports_generated_by';
            columns: ['generated_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_report_exports_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      role_permissions: {
        Row: {
          permission_id: string;
          role_id: string;
        };
        Insert: {
          permission_id: string;
          role_id: string;
        };
        Update: {
          permission_id?: string;
          role_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_role_permissions_permission';
            columns: ['permission_id'];
            isOneToOne: false;
            referencedRelation: 'permissions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_role_permissions_role';
            columns: ['role_id'];
            isOneToOne: false;
            referencedRelation: 'roles';
            referencedColumns: ['id'];
          },
        ];
      };
      roles: {
        Row: {
          code: string;
          created_at: string;
          description: string | null;
          id: string;
          is_active: boolean;
          name: string;
          organization_id: string;
        };
        Insert: {
          code: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          organization_id: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          organization_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_roles_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      service_types: {
        Row: {
          category: string;
          code: string;
          created_at: string;
          id: string;
          is_active: boolean;
          is_fast_service: boolean;
          name: string;
          organization_id: string;
          sort_order: number;
        };
        Insert: {
          category: string;
          code: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          is_fast_service?: boolean;
          name: string;
          organization_id: string;
          sort_order?: number;
        };
        Update: {
          category?: string;
          code?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          is_fast_service?: boolean;
          name?: string;
          organization_id?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_service_types_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      tasks: {
        Row: {
          blocker: string | null;
          completed_at: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          dossier_id: string;
          due_at: string | null;
          id: string;
          owner_id: string | null;
          status: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          blocker?: string | null;
          completed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          dossier_id: string;
          due_at?: string | null;
          id?: string;
          owner_id?: string | null;
          status?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          blocker?: string | null;
          completed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          dossier_id?: string;
          due_at?: string | null;
          id?: string;
          owner_id?: string | null;
          status?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_tasks_created_by';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_tasks_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'dossiers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_tasks_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_legal_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_tasks_dossier';
            columns: ['dossier_id'];
            isOneToOne: false;
            referencedRelation: 'vw_transaction_register';
            referencedColumns: ['dossier_id'];
          },
          {
            foreignKeyName: 'fk_tasks_owner';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      user_roles: {
        Row: {
          assigned_at: string;
          assigned_by: string | null;
          role_id: string;
          user_id: string;
        };
        Insert: {
          assigned_at?: string;
          assigned_by?: string | null;
          role_id: string;
          user_id: string;
        };
        Update: {
          assigned_at?: string;
          assigned_by?: string | null;
          role_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_user_roles_assigner';
            columns: ['assigned_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_user_roles_profile';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_user_roles_role';
            columns: ['role_id'];
            isOneToOne: false;
            referencedRelation: 'roles';
            referencedColumns: ['id'];
          },
        ];
      };
      vehicle_assets: {
        Row: {
          asset_id: string;
          brand: string | null;
          chassis_no: string | null;
          color: string | null;
          engine_no: string | null;
          license_plate: string | null;
          model_year: number | null;
          registration_no: string | null;
          vehicle_type: string | null;
        };
        Insert: {
          asset_id: string;
          brand?: string | null;
          chassis_no?: string | null;
          color?: string | null;
          engine_no?: string | null;
          license_plate?: string | null;
          model_year?: number | null;
          registration_no?: string | null;
          vehicle_type?: string | null;
        };
        Update: {
          asset_id?: string;
          brand?: string | null;
          chassis_no?: string | null;
          color?: string | null;
          engine_no?: string | null;
          license_plate?: string | null;
          model_year?: number | null;
          registration_no?: string | null;
          vehicle_type?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_vehicle_assets_asset';
            columns: ['asset_id'];
            isOneToOne: true;
            referencedRelation: 'assets';
            referencedColumns: ['id'];
          },
        ];
      };
      witness_clause_templates: {
        Row: {
          code: string;
          content: string;
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          organization_id: string;
          updated_at: string;
          version: number;
        };
        Insert: {
          code: string;
          content: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          organization_id: string;
          updated_at?: string;
          version?: number;
        };
        Update: {
          code?: string;
          content?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          organization_id?: string;
          updated_at?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_wct_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      pg_all_foreign_keys: {
        Row: {
          fk_columns: unknown[] | null;
          fk_constraint_name: unknown;
          fk_schema_name: unknown;
          fk_table_name: unknown;
          fk_table_oid: unknown;
          is_deferrable: boolean | null;
          is_deferred: boolean | null;
          match_type: string | null;
          on_delete: string | null;
          on_update: string | null;
          pk_columns: unknown[] | null;
          pk_constraint_name: unknown;
          pk_index_name: unknown;
          pk_schema_name: unknown;
          pk_table_name: unknown;
          pk_table_oid: unknown;
        };
        Relationships: [];
      };
      tap_funky: {
        Row: {
          args: string | null;
          is_definer: boolean | null;
          is_strict: boolean | null;
          is_visible: boolean | null;
          kind: unknown;
          langoid: unknown;
          name: unknown;
          oid: unknown;
          owner: unknown;
          returns: string | null;
          returns_set: boolean | null;
          schema: unknown;
          volatility: string | null;
        };
        Relationships: [];
      };
      vw_cash_balance_daily: {
        Row: {
          account_name: string | null;
          account_type: string | null;
          balance_date: string | null;
          branch_id: string | null;
          cash_inflow: number | null;
          cash_outflow: number | null;
          financial_account_id: string | null;
          net_change: number | null;
          organization_id: string | null;
        };
        Relationships: [];
      };
      vw_daily_actual_receipts: {
        Row: {
          branch_id: string | null;
          financial_account_id: string | null;
          method: string | null;
          organization_id: string | null;
          payment_count: number | null;
          receipt_date: string | null;
          total_amount: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_payments_branch';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_payments_financial_account';
            columns: ['financial_account_id'];
            isOneToOne: false;
            referencedRelation: 'financial_accounts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_payments_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      vw_expense_breakdown: {
        Row: {
          amount: number | null;
          branch_id: string | null;
          category_code: string | null;
          category_name: string | null;
          counterparty_name: string | null;
          counterparty_type: string | null;
          description: string | null;
          expense_date: string | null;
          financial_account_name: string | null;
          month_start: string | null;
          organization_id: string | null;
          payment_method: string | null;
          status: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_expenses_branch';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_expenses_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      vw_legal_register: {
        Row: {
          asset_description: string | null;
          branch_id: string | null;
          contract_type_name: string | null;
          dossier_id: string | null;
          fee_government_amount: number | null;
          fee_service_amount: number | null;
          notary_name: string | null;
          note: string | null;
          organization_id: string | null;
          parties_display: string | null;
          scc_number: string | null;
          scc_numeric: number | null;
          transaction_date: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_dossiers_branch';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossiers_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      vw_monthly_income_expense: {
        Row: {
          branch_id: string | null;
          management_delta: number | null;
          month_start: string | null;
          organization_id: string | null;
          total_expense: number | null;
          total_income: number | null;
        };
        Relationships: [];
      };
      vw_payment_reconciliation: {
        Row: {
          allocated_amount: number | null;
          allocation_count: number | null;
          branch_id: string | null;
          financial_account_name: string | null;
          method: string | null;
          organization_id: string | null;
          payment_amount: number | null;
          payment_id: string | null;
          received_at: string | null;
          received_by_name: string | null;
          reference_no: string | null;
          status: string | null;
          unallocated_amount: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_payments_branch';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_payments_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      vw_staff_productivity: {
        Row: {
          branch_id: string | null;
          dossier_count: number | null;
          issued_count: number | null;
          organization_id: string | null;
          period_end: string | null;
          period_start: string | null;
          role: string | null;
          staff_code: string | null;
          staff_id: string | null;
          staff_name: string | null;
          total_fees: number | null;
          total_received: number | null;
        };
        Relationships: [];
      };
      vw_transaction_register: {
        Row: {
          actual_received: number | null;
          branch_id: string | null;
          content: string | null;
          contract_type_id: string | null;
          customer_name: string | null;
          dossier_id: string | null;
          dossier_status: string | null;
          notary_code: string | null;
          organization_id: string | null;
          payment_status: string | null;
          report_note: string | null;
          row_number: number | null;
          scc_number: string | null;
          scc_numeric: number | null;
          service_type_id: string | null;
          staff_code: string | null;
          transaction_date: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_dossiers_branch';
            columns: ['branch_id'];
            isOneToOne: false;
            referencedRelation: 'branches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossiers_contract_type';
            columns: ['contract_type_id'];
            isOneToOne: false;
            referencedRelation: 'contract_types';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossiers_organization';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fk_dossiers_service_type';
            columns: ['service_type_id'];
            isOneToOne: false;
            referencedRelation: 'service_types';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Functions: {
      _cleanup: { Args: never; Returns: boolean };
      _contract_on: { Args: { '': string }; Returns: unknown };
      _currtest: { Args: never; Returns: number };
      _db_privs: { Args: never; Returns: unknown[] };
      _extensions: { Args: never; Returns: unknown[] };
      _get: { Args: { '': string }; Returns: number };
      _get_latest: { Args: { '': string }; Returns: number[] };
      _get_note: { Args: { '': string }; Returns: string };
      _is_verbose: { Args: never; Returns: boolean };
      _prokind: { Args: { p_oid: unknown }; Returns: unknown };
      _query: { Args: { '': string }; Returns: string };
      _refine_vol: { Args: { '': string }; Returns: string };
      _retval: { Args: { '': string }; Returns: string };
      _table_privs: { Args: never; Returns: unknown[] };
      _temptypes: { Args: { '': string }; Returns: string };
      _todo: { Args: never; Returns: string };
      col_is_null:
        | {
            Args: {
              column_name: unknown;
              description?: string;
              schema_name: unknown;
              table_name: unknown;
            };
            Returns: string;
          }
        | {
            Args: {
              column_name: unknown;
              description?: string;
              table_name: unknown;
            };
            Returns: string;
          };
      col_not_null:
        | {
            Args: {
              column_name: unknown;
              description?: string;
              schema_name: unknown;
              table_name: unknown;
            };
            Returns: string;
          }
        | {
            Args: {
              column_name: unknown;
              description?: string;
              table_name: unknown;
            };
            Returns: string;
          };
      diag:
        | {
            Args: { msg: unknown };
            Returns: {
              error: true;
            } & 'Could not choose the best candidate function between: public.diag(msg => text), public.diag(msg => anyelement). Try renaming the parameters or the function itself in the database so function overloading can be resolved';
          }
        | {
            Args: { msg: string };
            Returns: {
              error: true;
            } & 'Could not choose the best candidate function between: public.diag(msg => text), public.diag(msg => anyelement). Try renaming the parameters or the function itself in the database so function overloading can be resolved';
          };
      diag_test_name: { Args: { '': string }; Returns: string };
      do_tap: { Args: never; Returns: string[] } | { Args: { '': string }; Returns: string[] };
      fail: { Args: never; Returns: string } | { Args: { '': string }; Returns: string };
      findfuncs: { Args: { '': string }; Returns: string[] };
      finish: { Args: { exception_on_failure?: boolean }; Returns: string[] };
      fn_current_branch_id: { Args: never; Returns: string };
      fn_current_org_id: { Args: never; Returns: string };
      fn_has_permission:
        | { Args: { _permission_code: string }; Returns: boolean }
        | {
            Args: { _permission_code: string; _user_id: string };
            Returns: boolean;
          };
      fn_is_active_user: { Args: never; Returns: boolean };
      fn_normalize_vietnamese: { Args: { input: string }; Returns: string };
      format_type_string: { Args: { '': string }; Returns: string };
      has_unique: { Args: { '': string }; Returns: string };
      in_todo: { Args: never; Returns: boolean };
      is_empty: { Args: { '': string }; Returns: string };
      isnt_empty: { Args: { '': string }; Returns: string };
      lives_ok: { Args: { '': string }; Returns: string };
      no_plan: { Args: never; Returns: boolean[] };
      num_failed: { Args: never; Returns: number };
      os_name: { Args: never; Returns: string };
      pass: { Args: never; Returns: string } | { Args: { '': string }; Returns: string };
      pg_version: { Args: never; Returns: string };
      pg_version_num: { Args: never; Returns: number };
      pgtap_version: { Args: never; Returns: number };
      rpc_allocate_payment: {
        Args: { _actor_id: string; _allocations: Json; _payment_id: string };
        Returns: {
          allocation_count: number;
          remaining: number;
          total_allocated: number;
        }[];
      };
      rpc_close_period: {
        Args: {
          _actor_id: string;
          _branch_id?: string;
          _period_end: string;
          _period_start: string;
          _period_type: string;
        };
        Returns: {
          already_closed: boolean;
          period_closing_id: string;
          summary_json: Json;
        }[];
      };
      rpc_correct_number: {
        Args: {
          _actor_id: string;
          _issued_number_id: string;
          _reason: string;
          _reissue: boolean;
        };
        Returns: {
          new_number_id: string;
          new_number_text: string;
          voided_number_id: string;
          voided_number_text: string;
        }[];
      };
      rpc_create_dossier: {
        Args: { _actor_id: string; _dossier_data: Json };
        Returns: {
          dossier_code: string;
          dossier_id: string;
        }[];
      };
      rpc_issue_number: {
        Args: {
          _actor_id: string;
          _dossier_id: string;
          _idempotency_key?: string;
          _sequence_code: string;
        };
        Returns: {
          already_existed: boolean;
          issued_number_id: string;
          number_text: string;
          numeric_value: number;
        }[];
      };
      rpc_transition_dossier: {
        Args: {
          _actor_id: string;
          _assignment?: Json;
          _dossier_id: string;
          _reason?: string;
          _target_status: string;
        };
        Returns: {
          dossier_id: string;
          from_status: string;
          step_history_id: string;
          success: boolean;
          to_status: string;
        }[];
      };
      rpc_void_payment: {
        Args: { _actor_id: string; _payment_id: string; _reason: string };
        Returns: boolean;
      };
      runtests: { Args: never; Returns: string[] } | { Args: { '': string }; Returns: string[] };
      show_limit: { Args: never; Returns: number };
      show_trgm: { Args: { '': string }; Returns: string[] };
      skip:
        | { Args: { '': string }; Returns: string }
        | { Args: { how_many: number; why: string }; Returns: string };
      throws_ok: { Args: { '': string }; Returns: string };
      todo:
        | { Args: { how_many: number }; Returns: boolean[] }
        | { Args: { how_many: number; why: string }; Returns: boolean[] }
        | { Args: { why: string }; Returns: boolean[] }
        | { Args: { how_many: number; why: string }; Returns: boolean[] };
      todo_end: { Args: never; Returns: boolean[] };
      todo_start:
        { Args: never; Returns: boolean[] } | { Args: { '': string }; Returns: boolean[] };
      unaccent: { Args: { '': string }; Returns: string };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      _time_trial_type: {
        a_time: number | null;
      };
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
