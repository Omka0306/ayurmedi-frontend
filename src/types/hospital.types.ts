/**
 * Hospital Management Types
 */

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
    admin_email: string;
    admin_password: string;
    admin_full_name: string;
}

export interface Hospital {
    hospital_id: string;
    hospital_code: string;
    name: string;
    address: string;
    city: string;
    state: string;
    country: string;
    pincode: string;
    contact_number: string;
    email: string;
    created_at: string;
    updated_at: string;
}

export interface HospitalRegistrationResponse {
    success: boolean;
    data: {
        hospital: Hospital;
        admin_user: {
            user_id: string;
            email: string;
            full_name: string;
            role: string;
        };
    };
    message: string;
}
