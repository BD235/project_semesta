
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
            "budget_allocations": {
                  Row: {
                    "amount": number,"budget_id": string,"created_at": string,"deleted_at": string | null,"id": string,"operation_id": string,"reason": string,"source_budget_id": string | null,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"budget_id": string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"operation_id": string,"reason": string,"source_budget_id"?: string | null,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "amount"?: number,"budget_id"?: string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"operation_id"?: string,"reason"?: string,"source_budget_id"?: string | null,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_budget_allocations_budget"
      columns: ["budget_id","user_id"]
isOneToOne: false
      referencedRelation: "budgets"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_budget_allocations_source"
      columns: ["source_budget_id","user_id"]
isOneToOne: false
      referencedRelation: "budgets"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"budgets": {
                  Row: {
                    "category_id": string,"created_at": string,"deleted_at": string | null,"id": string,"period_id": string,"rollover_policy": string,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"period_id": string,"rollover_policy"?: string,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "category_id"?: string,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"period_id"?: string,"rollover_policy"?: string,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_budgets_category"
      columns: ["category_id","user_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_budgets_period"
      columns: ["period_id","user_id"]
isOneToOne: false
      referencedRelation: "financial_periods"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"categories": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"icon_key": string,"id": string,"is_essential": boolean,"kind": string,"name": string,"parent_id": string | null,"sort_order": number,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"icon_key"?: string,"id"?: string,"is_essential"?: boolean,"kind": string,"name": string,"parent_id"?: string | null,"sort_order"?: number,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"icon_key"?: string,"id"?: string,"is_essential"?: boolean,"kind"?: string,"name"?: string,"parent_id"?: string | null,"sort_order"?: number,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_categories_parent"
      columns: ["parent_id","user_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"change_batches": {
                  Row: {
                    "changes": NonNullable<Json>,"created_at": string,"id": string,"operation_id": string,"revision": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "changes": NonNullable<Json>,"created_at"?: string,"id"?: string,"operation_id": string,"revision": number,"user_id": string
                  }
                  Update: {
                    "changes"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"operation_id"?: string,"revision"?: number,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"debt_payments": {
                  Row: {
                    "created_at": string,"debt_id": string,"deleted_at": string | null,"id": string,"interest_amount": number,"paid_at": string,"principal_amount": number,"transaction_id": string,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"debt_id": string,"deleted_at"?: string | null,"id"?: string,"interest_amount"?: number,"paid_at": string,"principal_amount": number,"transaction_id": string,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "created_at"?: string,"debt_id"?: string,"deleted_at"?: string | null,"id"?: string,"interest_amount"?: number,"paid_at"?: string,"principal_amount"?: number,"transaction_id"?: string,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_debt_payments_debt"
      columns: ["debt_id","user_id"]
isOneToOne: false
      referencedRelation: "debts"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_debt_payments_tx"
      columns: ["transaction_id","user_id"]
isOneToOne: false
      referencedRelation: "transactions"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"debts": {
                  Row: {
                    "counterparty_name": string,"created_at": string,"deleted_at": string | null,"direction": string,"due_date": string | null,"id": string,"note": string | null,"opened_on": string,"opening_transaction_id": string | null,"principal_amount": number,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "counterparty_name": string,"created_at"?: string,"deleted_at"?: string | null,"direction": string,"due_date"?: string | null,"id"?: string,"note"?: string | null,"opened_on"?: string,"opening_transaction_id"?: string | null,"principal_amount": number,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "counterparty_name"?: string,"created_at"?: string,"deleted_at"?: string | null,"direction"?: string,"due_date"?: string | null,"id"?: string,"note"?: string | null,"opened_on"?: string,"opening_transaction_id"?: string | null,"principal_amount"?: number,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_debts_opening_tx"
      columns: ["opening_transaction_id","user_id"]
isOneToOne: false
      referencedRelation: "transactions"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"devices": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"id": string,"last_seen_at": string,"platform": string,"push_token": string | null,"revoked_at": string | null,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"id"?: string,"last_seen_at"?: string,"platform": string,"push_token"?: string | null,"revoked_at"?: string | null,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"id"?: string,"last_seen_at"?: string,"platform"?: string,"push_token"?: string | null,"revoked_at"?: string | null,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"financial_periods": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"end_date": string,"id": string,"start_date": string,"status": string,"timezone_snapshot": string,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"end_date": string,"id"?: string,"start_date": string,"status"?: string,"timezone_snapshot"?: string,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"end_date"?: string,"id"?: string,"start_date"?: string,"status"?: string,"timezone_snapshot"?: string,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"goal_contributions": {
                  Row: {
                    "amount": number,"contributed_at": string,"created_at": string,"deleted_at": string | null,"goal_id": string,"id": string,"transaction_id": string | null,"updated_at": string,"user_id": string,"version": number,"wallet_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"contributed_at": string,"created_at"?: string,"deleted_at"?: string | null,"goal_id": string,"id"?: string,"transaction_id"?: string | null,"updated_at"?: string,"user_id": string,"version"?: number,"wallet_id": string
                  }
                  Update: {
                    "amount"?: number,"contributed_at"?: string,"created_at"?: string,"deleted_at"?: string | null,"goal_id"?: string,"id"?: string,"transaction_id"?: string | null,"updated_at"?: string,"user_id"?: string,"version"?: number,"wallet_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_goal_contributions_goal"
      columns: ["goal_id","user_id"]
isOneToOne: false
      referencedRelation: "goals"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_goal_contributions_tx"
      columns: ["transaction_id","user_id"]
isOneToOne: false
      referencedRelation: "transactions"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_goal_contributions_wallet"
      columns: ["wallet_id","user_id"]
isOneToOne: false
      referencedRelation: "wallets"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"goals": {
                  Row: {
                    "created_at": string,"deadline": string | null,"deleted_at": string | null,"id": string,"name": string,"status": string,"target_amount": number,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deadline"?: string | null,"deleted_at"?: string | null,"id"?: string,"name": string,"status"?: string,"target_amount": number,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "created_at"?: string,"deadline"?: string | null,"deleted_at"?: string | null,"id"?: string,"name"?: string,"status"?: string,"target_amount"?: number,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"mutation_receipts": {
                  Row: {
                    "created_at": string,"id": string,"operation_id": string,"request_hash": string,"result": NonNullable<Json>,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"operation_id": string,"request_hash": string,"result": NonNullable<Json>,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"operation_id"?: string,"request_hash"?: string,"result"?: NonNullable<Json>,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notification_preferences": {
                  Row: {
                    "bill_enabled": boolean,"budget_enabled": boolean,"created_at": string,"debt_enabled": boolean,"deleted_at": string | null,"hide_amounts": boolean,"id": string,"quiet_end": string | null,"quiet_start": string | null,"updated_at": string,"user_id": string,"version": number,"weekly_enabled": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "bill_enabled"?: boolean,"budget_enabled"?: boolean,"created_at"?: string,"debt_enabled"?: boolean,"deleted_at"?: string | null,"hide_amounts"?: boolean,"id"?: string,"quiet_end"?: string | null,"quiet_start"?: string | null,"updated_at"?: string,"user_id": string,"version"?: number,"weekly_enabled"?: boolean
                  }
                  Update: {
                    "bill_enabled"?: boolean,"budget_enabled"?: boolean,"created_at"?: string,"debt_enabled"?: boolean,"deleted_at"?: string | null,"hide_amounts"?: boolean,"id"?: string,"quiet_end"?: string | null,"quiet_start"?: string | null,"updated_at"?: string,"user_id"?: string,"version"?: number,"weekly_enabled"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"notifications": {
                  Row: {
                    "body": string,"created_at": string,"dedup_key": string,"deleted_at": string | null,"entity_id": string | null,"id": string,"kind": string,"read_at": string | null,"scheduled_at": string,"title": string,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"dedup_key": string,"deleted_at"?: string | null,"entity_id"?: string | null,"id"?: string,"kind": string,"read_at"?: string | null,"scheduled_at"?: string,"title": string,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"dedup_key"?: string,"deleted_at"?: string | null,"entity_id"?: string | null,"id"?: string,"kind"?: string,"read_at"?: string | null,"scheduled_at"?: string,"title"?: string,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"currency": string,"cycle_type": string,"deleted_at": string | null,"display_name": string | null,"id": string,"income_day": number | null,"onboarding_completed_at": string | null,"timezone": string,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"currency"?: string,"cycle_type"?: string,"deleted_at"?: string | null,"display_name"?: string | null,"id"?: string,"income_day"?: number | null,"onboarding_completed_at"?: string | null,"timezone"?: string,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "created_at"?: string,"currency"?: string,"cycle_type"?: string,"deleted_at"?: string | null,"display_name"?: string | null,"id"?: string,"income_day"?: number | null,"onboarding_completed_at"?: string | null,"timezone"?: string,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"receipt_attachments": {
                  Row: {
                    "confirmed_at": string | null,"created_at": string,"deleted_at": string | null,"extracted_data": Json | null,"id": string,"mime_type": string,"size_bytes": number,"storage_path": string,"transaction_id": string,"updated_at": string,"upload_status": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "confirmed_at"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"extracted_data"?: Json | null,"id"?: string,"mime_type": string,"size_bytes": number,"storage_path": string,"transaction_id": string,"updated_at"?: string,"upload_status"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "confirmed_at"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"extracted_data"?: Json | null,"id"?: string,"mime_type"?: string,"size_bytes"?: number,"storage_path"?: string,"transaction_id"?: string,"updated_at"?: string,"upload_status"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_receipt_attachments_tx"
      columns: ["transaction_id","user_id"]
isOneToOne: false
      referencedRelation: "transactions"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"recurring_occurrences": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"due_date": string,"expected_amount": number,"id": string,"rule_id": string,"status": string,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"due_date": string,"expected_amount": number,"id"?: string,"rule_id": string,"status"?: string,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"due_date"?: string,"expected_amount"?: number,"id"?: string,"rule_id"?: string,"status"?: string,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_recurring_occurrences_rule"
      columns: ["rule_id","user_id"]
isOneToOne: false
      referencedRelation: "recurring_rules"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"recurring_rules": {
                  Row: {
                    "amount": number,"anchor_date": string,"category_id": string,"created_at": string,"deleted_at": string | null,"end_date": string | null,"frequency": string,"id": string,"interval_count": number,"is_active": boolean,"kind": string,"mode": string,"name": string,"next_due_date": string,"timezone": string,"updated_at": string,"user_id": string,"version": number,"wallet_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"anchor_date": string,"category_id": string,"created_at"?: string,"deleted_at"?: string | null,"end_date"?: string | null,"frequency": string,"id"?: string,"interval_count"?: number,"is_active"?: boolean,"kind": string,"mode"?: string,"name": string,"next_due_date": string,"timezone"?: string,"updated_at"?: string,"user_id": string,"version"?: number,"wallet_id": string
                  }
                  Update: {
                    "amount"?: number,"anchor_date"?: string,"category_id"?: string,"created_at"?: string,"deleted_at"?: string | null,"end_date"?: string | null,"frequency"?: string,"id"?: string,"interval_count"?: number,"is_active"?: boolean,"kind"?: string,"mode"?: string,"name"?: string,"next_due_date"?: string,"timezone"?: string,"updated_at"?: string,"user_id"?: string,"version"?: number,"wallet_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_recurring_rules_category"
      columns: ["category_id","user_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_recurring_rules_wallet"
      columns: ["wallet_id","user_id"]
isOneToOne: false
      referencedRelation: "wallets"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"split_expenses": {
                  Row: {
                    "category_id": string | null,"created_at": string,"deleted_at": string | null,"group_id": string,"id": string,"occurred_at": string,"split_method": string,"status": string,"title": string,"total_amount": number,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"group_id": string,"id"?: string,"occurred_at": string,"split_method": string,"status"?: string,"title": string,"total_amount": number,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "category_id"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"group_id"?: string,"id"?: string,"occurred_at"?: string,"split_method"?: string,"status"?: string,"title"?: string,"total_amount"?: number,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_split_expenses_category"
      columns: ["category_id","user_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_split_expenses_group"
      columns: ["group_id","user_id"]
isOneToOne: false
      referencedRelation: "split_groups"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"split_groups": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"deleted_at": string | null,"description": string | null,"id": string,"name": string,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"description"?: string | null,"id"?: string,"name": string,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"description"?: string | null,"id"?: string,"name"?: string,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"split_members": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"display_name": string,"group_id": string,"id": string,"is_self": boolean,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"display_name": string,"group_id": string,"id"?: string,"is_self"?: boolean,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"display_name"?: string,"group_id"?: string,"id"?: string,"is_self"?: boolean,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_split_members_group"
      columns: ["group_id","user_id"]
isOneToOne: false
      referencedRelation: "split_groups"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"split_payments": {
                  Row: {
                    "amount": number,"created_at": string,"deleted_at": string | null,"id": string,"member_id": string,"split_expense_id": string,"transaction_id": string | null,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"member_id": string,"split_expense_id": string,"transaction_id"?: string | null,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"member_id"?: string,"split_expense_id"?: string,"transaction_id"?: string | null,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_split_payments_expense"
      columns: ["split_expense_id","user_id"]
isOneToOne: false
      referencedRelation: "split_expenses"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_split_payments_member"
      columns: ["member_id","user_id"]
isOneToOne: false
      referencedRelation: "split_members"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_split_payments_tx"
      columns: ["transaction_id","user_id"]
isOneToOne: false
      referencedRelation: "transactions"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"split_settlements": {
                  Row: {
                    "amount": number,"created_at": string,"deleted_at": string | null,"from_member_id": string,"group_id": string,"id": string,"paid_at": string,"to_member_id": string,"transaction_id": string | null,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"deleted_at"?: string | null,"from_member_id": string,"group_id": string,"id"?: string,"paid_at": string,"to_member_id": string,"transaction_id"?: string | null,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"deleted_at"?: string | null,"from_member_id"?: string,"group_id"?: string,"id"?: string,"paid_at"?: string,"to_member_id"?: string,"transaction_id"?: string | null,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_split_settlements_from"
      columns: ["from_member_id","user_id"]
isOneToOne: false
      referencedRelation: "split_members"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_split_settlements_group"
      columns: ["group_id","user_id"]
isOneToOne: false
      referencedRelation: "split_groups"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_split_settlements_to"
      columns: ["to_member_id","user_id"]
isOneToOne: false
      referencedRelation: "split_members"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_split_settlements_tx"
      columns: ["transaction_id","user_id"]
isOneToOne: false
      referencedRelation: "transactions"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"split_shares": {
                  Row: {
                    "amount_due": number,"basis_points": number | null,"created_at": string,"deleted_at": string | null,"id": string,"member_id": string,"split_expense_id": string,"updated_at": string,"user_id": string,"version": number,"weight": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_due"?: number,"basis_points"?: number | null,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"member_id": string,"split_expense_id": string,"updated_at"?: string,"user_id": string,"version"?: number,"weight"?: number | null
                  }
                  Update: {
                    "amount_due"?: number,"basis_points"?: number | null,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"member_id"?: string,"split_expense_id"?: string,"updated_at"?: string,"user_id"?: string,"version"?: number,"weight"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_split_shares_expense"
      columns: ["split_expense_id","user_id"]
isOneToOne: false
      referencedRelation: "split_expenses"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_split_shares_member"
      columns: ["member_id","user_id"]
isOneToOne: false
      referencedRelation: "split_members"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"sync_state": {
                  Row: {
                    "id": string,"last_revision": number,"min_available_revision": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"last_revision"?: number,"min_available_revision"?: number,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "id"?: string,"last_revision"?: number,"min_available_revision"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"transaction_entries": {
                  Row: {
                    "amount": number,"category_id": string | null,"created_at": string,"debt_id": string | null,"deleted_at": string | null,"goal_id": string | null,"id": string,"report_amount": number,"report_kind": string,"split_expense_id": string | null,"transaction_id": string,"updated_at": string,"user_id": string,"version": number,"wallet_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"category_id"?: string | null,"created_at"?: string,"debt_id"?: string | null,"deleted_at"?: string | null,"goal_id"?: string | null,"id"?: string,"report_amount"?: number,"report_kind"?: string,"split_expense_id"?: string | null,"transaction_id": string,"updated_at"?: string,"user_id": string,"version"?: number,"wallet_id"?: string | null
                  }
                  Update: {
                    "amount"?: number,"category_id"?: string | null,"created_at"?: string,"debt_id"?: string | null,"deleted_at"?: string | null,"goal_id"?: string | null,"id"?: string,"report_amount"?: number,"report_kind"?: string,"split_expense_id"?: string | null,"transaction_id"?: string,"updated_at"?: string,"user_id"?: string,"version"?: number,"wallet_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_transaction_entries_category"
      columns: ["category_id","user_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_transaction_entries_debt"
      columns: ["debt_id","user_id"]
isOneToOne: false
      referencedRelation: "debts"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_transaction_entries_goal"
      columns: ["goal_id","user_id"]
isOneToOne: false
      referencedRelation: "goals"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_transaction_entries_split"
      columns: ["split_expense_id","user_id"]
isOneToOne: false
      referencedRelation: "split_expenses"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_transaction_entries_tx"
      columns: ["transaction_id","user_id"]
isOneToOne: false
      referencedRelation: "transactions"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_transaction_entries_wallet"
      columns: ["wallet_id","user_id"]
isOneToOne: false
      referencedRelation: "wallets"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"transactions": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"id": string,"kind": string,"note": string | null,"occurred_at": string,"recurring_occurrence_id": string | null,"reverses_transaction_id": string | null,"source": string,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"id"?: string,"kind": string,"note"?: string | null,"occurred_at": string,"recurring_occurrence_id"?: string | null,"reverses_transaction_id"?: string | null,"source"?: string,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"id"?: string,"kind"?: string,"note"?: string | null,"occurred_at"?: string,"recurring_occurrence_id"?: string | null,"reverses_transaction_id"?: string | null,"source"?: string,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "fk_transactions_occurrence"
      columns: ["recurring_occurrence_id","user_id"]
isOneToOne: false
      referencedRelation: "recurring_occurrences"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "fk_transactions_reverse"
      columns: ["reverses_transaction_id","user_id"]
isOneToOne: false
      referencedRelation: "transactions"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"wallets": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"deleted_at": string | null,"id": string,"include_in_spendable": boolean,"kind": string,"name": string,"updated_at": string,"user_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"include_in_spendable"?: boolean,"kind": string,"name": string,"updated_at"?: string,"user_id": string,"version"?: number
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"include_in_spendable"?: boolean,"kind"?: string,"name"?: string,"updated_at"?: string,"user_id"?: string,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "_lock_and_bump_sync":
{ Args: { "p_changes": Json,"p_operation_id": string,"p_user_id": string }; Returns: number
                           },
"allocate_budget":
{ Args: { "p_amount": number,"p_category_id": string,"p_operation_id": string,"p_period_id": string,"p_reason"?: string }; Returns: Json
                           },
"create_wallet_with_opening_balance":
{ Args: { "p_include_in_spendable"?: boolean,"p_initial_balance"?: number,"p_kind": string,"p_name": string,"p_operation_id": string }; Returns: Json
                           },
"post_transaction":
{ Args: { "p_amount": number,"p_base_version": number,"p_category_id": string,"p_note"?: string,"p_occurred_at": string,"p_operation_id": string,"p_report_kind": string,"p_wallet_id": string }; Returns: Json
                           },
"record_debt_payment":
{ Args: { "p_debt_id": string,"p_interest_amount"?: number,"p_interest_category_id"?: string,"p_note"?: string,"p_operation_id": string,"p_paid_at"?: string,"p_principal_amount": number,"p_wallet_id": string }; Returns: Json
                           },
"record_goal_contribution":
{ Args: { "p_amount": number,"p_contributed_at"?: string,"p_goal_id": string,"p_operation_id": string,"p_wallet_id": string }; Returns: Json
                           },
"record_split_expense":
{ Args: { "p_category_id": string,"p_group_id": string,"p_occurred_at"?: string,"p_operation_id": string,"p_payer_member_id": string,"p_shares": Json,"p_split_method": string,"p_title": string,"p_total_amount": number,"p_wallet_id": string }; Returns: Json
                           },
"transfer_wallet":
{ Args: { "p_amount": number,"p_dest_wallet_id": string,"p_fee"?: number,"p_fee_category_id"?: string,"p_note"?: string,"p_occurred_at"?: string,"p_operation_id": string,"p_source_wallet_id": string }; Returns: Json
                           },
"void_transaction":
{ Args: { "p_operation_id": string,"p_transaction_id": string }; Returns: Json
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
            
          }
        }
} as const
