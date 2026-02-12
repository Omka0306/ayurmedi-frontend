/**
 * Medicine Types
 */

export type MedicineType = 'kashay' | 'tail' | 'churna' | 'vati' | 'avaleha' | 'arishta';

export interface Medicine {
    medicine_id: string;
    name_mr: string;
    name_en: string;
    medicine_type: MedicineType;
    price: number;
    description?: string;
    created_at: string;
    updated_at: string;
}

export interface MedicinesByType {
    kashay: Medicine[];
    tail: Medicine[];
    churna: Medicine[];
    vati: Medicine[];
    avaleha: Medicine[];
    arishta: Medicine[];
}

export interface MedicinesByTypeResponse {
    success: boolean;
    data: {
        medicines_by_type: MedicinesByType;
    };
}

export interface CreateMedicineRequest {
    name_mr: string;
    name_en: string;
    medicine_type: MedicineType;
    price: number;
    description?: string;
}
