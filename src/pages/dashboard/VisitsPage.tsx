import { Card, CardHeader, CardTitle, CardBody } from '../../components/ui/Card';

const VisitsPage = () => {
    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Visits</h1>
                <p className="text-gray-600">Track and manage patient visits</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Visit Management</CardTitle>
                </CardHeader>
                <CardBody>
                    <p className="text-gray-500">Visit tracking interface will be implemented here...</p>
                </CardBody>
            </Card>
        </div>
    );
};

export default VisitsPage;
