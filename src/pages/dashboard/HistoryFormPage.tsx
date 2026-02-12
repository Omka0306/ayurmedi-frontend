import { Card, CardHeader, CardTitle, CardBody } from '../../components/ui/Card';

const HistoryFormPage = () => {
    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Patient History Form</h1>
                <p className="text-gray-600">Capture patient medical history and symptoms</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Medical History</CardTitle>
                </CardHeader>
                <CardBody>
                    <p className="text-gray-500">Dynamic history form builder will be implemented here...</p>
                </CardBody>
            </Card>
        </div>
    );
};

export default HistoryFormPage;
