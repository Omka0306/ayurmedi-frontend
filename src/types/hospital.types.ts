/**
 * Hospital Type Definitions
 */

export interface Hospital {
    hospital_id: string;
    hospital_code: string;
    name: string;
    registration_no?: string;
    type?: 'PRIVATE' | 'GOVERNMENT' | 'CHARITABLE';
    owner_name?: string;
    email?: string;
    website?: string;
    address?: string;
    city?: string;
    state?: string;
    country?: string;
    pincode?: string;
    contact_number?: string;
    subscription_plan?: 'BASIC' | 'PREMIUM' | 'ENTERPRISE';
    subscription_start?: string;
    subscription_end?: string;
    status: 'ACTIVE' | 'INACTIVE';
    created_at: string;
    updated_at?: string;
}

export interface HospitalRegistrationRequest {
    hospital_code: string;
    name: string;
    address: string;
    city: string;
    state: string;
    country: string;
    pincode: string;
    contact_number: string;
    email: string;
    admin_full_name: string;
    admin_email: string;
    admin_password: string;
}

export interface HospitalRegistrationResponse {
    success: boolean;
    message: string;
    data?: {
        hospital: Hospital;
        admin_user?: any;
    };
}

export interface HospitalsListResponse {
    success: boolean;
    data: {
        items: Hospital[];
        lastKey: string | null;
        count: number;
    };
}

export interface HospitalUpdateRequest {
    name?: string;
    email?: string;
    address?: string;
    city?: string;
    state?: string;
    country?: string;
    pincode?: string;
    contact_number?: string;
    status?: 'ACTIVE' | 'INACTIVE';
    type?: 'PRIVATE' | 'GOVERNMENT' | 'CHARITABLE';
    registration_no?: string;
    owner_name?: string;
    website?: string;
}

export interface HospitalUpdateResponse {
    success: boolean;
    message: string;
    data: Hospital;
}

export interface HospitalDeleteResponse {
    success: boolean;
    message: string;
    data: Hospital;
}
