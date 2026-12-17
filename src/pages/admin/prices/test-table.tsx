import { useState, useEffect } from 'react';
import AdminLayout from '@/components/AdminLayout';
import { getAdminActor } from '@/lib/admin/actor';

export default function TestTablePage() {
  type TableStatus = { success: boolean; recordCount: number | null };
  const [results, setResults] = useState<{ tableAccess: TableStatus; pricesAccess: TableStatus } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const testTable = async () => {
      try {
        const actor = await getAdminActor();
        if (!active) return;
        if (actor?.role !== 'admin') {
          setError('Administrator access required.');
          return;
        }

        const response = await fetch('/api/admin/prices/diagnose', { cache: 'no-store' });
        if (!response.ok) throw new Error();
        const { tests } = await response.json();
        if (active) setResults(tests);
      } catch {
        if (active) setError('Unable to check price tables.');
      } finally {
        if (active) setLoading(false);
      }
    };

    testTable();
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <AdminLayout>
        <div className="p-6">
          <h1 className="text-2xl font-bold mb-4">Testing Products Table</h1>
          <p>Loading...</p>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-4">Products Table Test Results</h1>

        {!results ? (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            <p>{error}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {[
              { name: 'Prices', status: results.pricesAccess },
              { name: 'Legacy product prices', status: results.tableAccess },
            ].map(({ name, status }) => (
              <div key={name} className="bg-white border rounded-lg p-4">
                <h2 className="text-lg font-semibold mb-2">{name}</h2>
                <p className={status.success ? 'text-green-600' : 'text-red-600'}>
                  {status.success ? (status.recordCount === null ? 'Accessible' : status.recordCount + ' records') : 'Access check failed'}
                </p>
              </div>
            ))}

            <div className="mt-6">
              <h3 className="text-lg font-semibold mb-2">API Endpoints for Testing:</h3>
              <ul className="space-y-2 text-sm">
                <li>• <a href="/api/admin/prices/simple-diagnose" className="text-blue-600 underline" target="_blank">/api/admin/prices/simple-diagnose</a></li>
                <li>• <a href="/api/admin/prices/diagnose" className="text-blue-600 underline" target="_blank">/api/admin/prices/diagnose</a></li>
                <li>• <a href="/api/admin/prices/check-table" className="text-blue-600 underline" target="_blank">/api/admin/prices/check-table</a></li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
