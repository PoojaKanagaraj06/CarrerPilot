import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { GraduationCap } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import Badge from '../../components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/Input';
import { EmptyState, Skeleton } from '../../components/ui/Feedback';

export default function OfficerStudentsPage() {
  const { institution } = useAuth();
  const [filters, setFilters] = useState({
    search: '',
    department: '',
    graduationYear: '',
    eligibleOnly: false,
  });

  const params = new URLSearchParams();
  if (filters.search.trim()) params.set('search', filters.search.trim());
  if (filters.department) params.set('department', filters.department);
  if (filters.graduationYear) params.set('graduationYear', filters.graduationYear);
  if (filters.eligibleOnly) params.set('eligibleOnly', 'true');

  const studentsQuery = useQuery({
    queryKey: ['officerStudents', filters],
    queryFn: async () => (await api.get(`/officer/students?${params.toString()}`)).data.data,
  });

  const students = studentsQuery.data?.students || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Student Management</h1>
        <p className="text-xs text-slate-500">
          Search and filter enrolled students in your institution. Skill analytics honor student consent.
        </p>
      </div>

      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-4">
          <Input
            placeholder="Search name, email, roll no..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
          <Select
            value={filters.department}
            onChange={(e) => setFilters({ ...filters, department: e.target.value })}
          >
            <option value="">All departments</option>
            {(institution?.departments || []).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
          <Select
            value={filters.graduationYear}
            onChange={(e) => setFilters({ ...filters, graduationYear: e.target.value })}
          >
            <option value="">All batches</option>
            {(institution?.graduationBatches || []).map((y) => (
              <option key={y} value={y}>
                Batch {y}
              </option>
            ))}
          </Select>
          <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.eligibleOnly}
              onChange={(e) => setFilters({ ...filters, eligibleOnly: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            Eligible (6+ CGPA, 0 backlogs)
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Enrolled Students ({students.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {studentsQuery.isLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : !students.length ? (
            <EmptyState
              icon={GraduationCap}
              title="No matching students"
              description="Adjust your search or department filters."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-500">
                    <th className="pb-3 font-medium">Student</th>
                    <th className="pb-3 font-medium">Department</th>
                    <th className="pb-3 font-medium">Batch</th>
                    <th className="pb-3 font-medium">CGPA / Backlogs</th>
                    <th className="pb-3 font-medium">Applications / Offers</th>
                    <th className="pb-3 font-medium">Skill Prep</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-slate-900">{s.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {s.rollNumber} &bull; {s.email}
                        </p>
                      </td>
                      <td className="py-3 pr-3 text-slate-700">{s.department}</td>
                      <td className="py-3 pr-3 text-slate-700">{s.graduationYear || '—'}</td>
                      <td className="py-3 pr-3">
                        <span className="font-semibold text-slate-900">
                          {s.cgpa !== null && s.cgpa !== undefined ? s.cgpa : '—'}
                        </span>{' '}
                        <span className="text-slate-500">({s.activeBacklogs} backlogs)</span>
                      </td>
                      <td className="py-3 pr-3">
                        <Badge tone="blue">{s.applicationsCount} apps</Badge>{' '}
                        {s.offersCount > 0 ? <Badge tone="green">{s.offersCount} offers</Badge> : null}
                      </td>
                      <td className="py-3">
                        {s.avgSkillPrep !== null ? (
                          <Badge tone="indigo">{s.avgSkillPrep}%</Badge>
                        ) : (
                          <span className="text-[11px] text-slate-400">Restricted / No data</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
