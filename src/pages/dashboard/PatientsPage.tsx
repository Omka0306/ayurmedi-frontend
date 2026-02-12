import { Card, CardHeader, CardTitle, CardBody } from '../../components/ui/Card';

const PatientsPage = () => {
    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Patients</h1>
                <p className="text-gray-600">Manage patient records and registrations</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Patient List</CardTitle>
                </CardHeader>
                <CardBody>
                    <p className="text-gray-500">Patient management interface will be implemented here...</p>
                </CardBody>
            </Card>
        </div>
    );
};

export default PatientsPage;
