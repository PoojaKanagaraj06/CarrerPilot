import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText } from 'lucide-react';
import api from '../../api/client';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { EmptyState, Skeleton } from '../../components/ui/Feedback';

export default function AuditLogsPage() {
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['adminAuditLogs', page],
    queryFn: async () => {
      const res = await api.get(`/admin/audit-logs?page=${page}&limit=15`);
      return res.data;
    },
  });

  const logs = data?.data?.logs || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: 0 };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Audit Logs</h1>
        <p className="text-xs text-slate-500">
          Immutable log of administrative and enrollment actions for your institution.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Activity History ({meta.total})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : !logs.length ? (
            <EmptyState
              icon={FileText}
              title="No audit events recorded"
              description="Actions such as creating officers or updating institution settings appear here."
            />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-500">
                      <th className="pb-3 font-medium">Action</th>
                      <th className="pb-3 font-medium">Summary</th>
                      <th className="pb-3 font-medium">Actor</th>
                      <th className="pb-3 font-medium">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {logs.map((log) => (
                      <tr key={log._id}>
                        <td className="py-3 pr-3">
                          <Badge tone="indigo">{log.action}</Badge>
                        </td>
                        <td className="py-3 pr-3 font-medium text-slate-800">{log.summary}</td>
                        <td className="py-3 pr-3 text-slate-600">
                          {log.actorId?.name || 'System'}{' '}
                          <span className="text-slate-400">({log.actorRole})</span>
                        </td>
                        <td className="py-3 text-slate-500 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span>
                  Page {meta.page} of {meta.totalPages}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
