import Hero from './Hero';
import Features from './Features';
import Workflow from './Workflow';
import Roles from './Roles';
import Testimonials from './Testimonials';
import Footer from '../../components/layout/Footer';

const LandingPage = () => {
    return (
        <div className="min-h-screen">
            <Hero />
            <div id="features">
                <Features />
            </div>
            <Workflow />
            <Roles />
            <Testimonials />
            <Footer />
        </div>
    );
};

export default LandingPage;
