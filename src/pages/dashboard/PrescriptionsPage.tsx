import { Card, CardHeader, CardTitle, CardBody } from '../../components/ui/Card';

const PrescriptionsPage = () => {
    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Prescriptions</h1>
                <p className="text-gray-600">Write and manage Ayurvedic prescriptions</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Prescription Writing</CardTitle>
                </CardHeader>
                <CardBody>
                    <p className="text-gray-500">Prescription interface with medicine database will be implemented here...</p>
                </CardBody>
            </Card>
        </div>
    );
};

export default PrescriptionsPage;
