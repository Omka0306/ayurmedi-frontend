/**
 * Dropdown Types
 */

export interface Dropdown {
    dropdown_id: string;
    dropdown_code: string;
    label_mr: string;
    label_en?: string;
    label: string; // Based on selected language
    section_name?: string;
    input_type: 'select' | 'multiselect' | 'text';
    sort_order: number;
    created_at: string;
    updated_at: string;
}

export interface DropdownOption {
    option_id: string;
    dropdown_id: string;
    value_code: string;
    label_mr: string;
    label_en?: string;
    label: string; // Based on selected language
    sort_order: number;
    created_at: string;
    updated_at: string;
}

export interface DropdownWithOptions extends Dropdown {
    options: DropdownOption[];
}

export interface CreateDropdownCategoryRequest {
    dropdown_code: string;
    label_mr: string;
    label_en?: string;
    section_name?: string;
    input_type?: 'select' | 'multiselect' | 'text';
    sort_order?: number;
}

export interface CreateDropdownOptionRequest {
    dropdown_id: string;
    value_code: string;
    label_mr: string;
    label_en?: string;
    sort_order?: number;
}

export interface AllDropdownsWithOptionsResponse {
    success: boolean;
    data: {
        dropdowns: DropdownWithOptions[];
    };
}

// Aliases for backward compatibility
export type DropdownCategory = Dropdown;
