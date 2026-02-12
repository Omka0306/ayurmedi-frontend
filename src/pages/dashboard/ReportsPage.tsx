import { Card, CardHeader, CardTitle, CardBody } from '../../components/ui/Card';

const ReportsPage = () => {
    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Reports & Analytics</h1>
                <p className="text-gray-600">View insights and generate reports</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Analytics Dashboard</CardTitle>
                </CardHeader>
                <CardBody>
                    <p className="text-gray-500">Reports and analytics interface will be implemented here...</p>
                </CardBody>
            </Card>
        </div>
    );
};

export default ReportsPage;
