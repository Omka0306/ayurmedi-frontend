// Minimal debug version to test React rendering
import { useEffect } from 'react';

function AppDebug() {
    useEffect(() => {
        console.log('App Debug Mounted Successfully!');
    }, []);

    return (
        <div style={{ padding: '20px', fontFamily: 'Arial' }}>
            <h1 style={{ color: 'green' }}>✅ React is Working!</h1>
            <p>If you see this, React is rendering correctly.</p>
            <p>Now testing router and components...</p>
        </div>
    );
}

export default AppDebug;
