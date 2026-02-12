import { Card, CardHeader, CardTitle, CardBody } from '../../components/ui/Card';

const BillingPage = () => {
    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Billing</h1>
                <p className="text-gray-600">Manage invoices and payments</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Invoice Management</CardTitle>
                </CardHeader>
                <CardBody>
                    <p className="text-gray-500">Billing and invoicing interface will be implemented here...</p>
                </CardBody>
            </Card>
        </div>
    );
};

export default BillingPage;
