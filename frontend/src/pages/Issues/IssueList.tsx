import React, { useEffect, useState } from 'react';
import { Table, Card, Tag, Select, Input, Row, Col, Button, Typography } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { issueApi, appApi } from '../../services/api';
import type { Issue, Application, PagedResult } from '../../types';
import { PRIORITIES, STATUSES, STATUS_COLORS, STATUS_LABELS, PRIORITY_COLORS, SLA_COLORS } from '../../types';
import dayjs from 'dayjs';

const { Title } = Typography;

const IssueList: React.FC = () => {
  const [data, setData] = useState<PagedResult<Issue>>({ items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0 });
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ applicationId: undefined as number | undefined, status: undefined as string | undefined, priority: undefined as string | undefined, search: '', page: 1 });
  const navigate = useNavigate();

  useEffect(() => {
    appApi.getActive().then(res => setApps(res.data));
  }, []);

  useEffect(() => {
    loadIssues();
  }, [filters]);

  const loadIssues = async () => {
    setLoading(true);
    try {
      const res = await issueApi.getAll(filters);
      setData(res.data);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: 'ID', dataIndex: 'id', width: 70,
      render: (id: number) => <a onClick={() => navigate(`/issues/${id}`)}>#{id}</a>,
    },
    { title: 'Title', dataIndex: 'title', ellipsis: true },
    { title: 'Application', dataIndex: 'applicationName', width: 140 },
    {
      title: 'Priority', dataIndex: 'priority', width: 100,
      render: (p: string) => <Tag color={PRIORITY_COLORS[p]}>{p}</Tag>,
    },
    {
      title: 'Status', dataIndex: 'status', width: 120,
      render: (s: string) => <Tag color={STATUS_COLORS[s]}>{STATUS_LABELS[s] || s}</Tag>,
    },
    {
      title: 'SLA', dataIndex: 'slaStatus', width: 90,
      render: (s: string) => <Tag color={SLA_COLORS[s]}>{s}</Tag>,
    },
    { title: 'Assignee', dataIndex: 'assigneeName', width: 130, render: (v: string) => v || '-' },
    { title: 'Reporter', dataIndex: 'reporterName', width: 130 },
    {
      title: 'Created', dataIndex: 'createdAt', width: 120,
      render: (d: string) => dayjs(d).format('DD/MM/YY HH:mm'),
    },
  ];

  return (
    <div>
      <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>Issues</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/issues/create')}>
          Report Issue
        </Button>
      </Row>
      <Card>
        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col xs={24} sm={12} md={6}>
            <Input placeholder="Search..." prefix={<SearchOutlined />} allowClear
              onChange={(e) => setFilters(f => ({ ...f, search: e.target.value, page: 1 }))} />
          </Col>
          <Col xs={12} sm={6} md={4}>
            <Select placeholder="Application" allowClear style={{ width: '100%' }}
              onChange={(v) => setFilters(f => ({ ...f, applicationId: v, page: 1 }))}>
              {apps.map(a => <Select.Option key={a.id} value={a.id}>{a.name}</Select.Option>)}
            </Select>
          </Col>
          <Col xs={12} sm={6} md={4}>
            <Select placeholder="Status" allowClear style={{ width: '100%' }}
              onChange={(v) => setFilters(f => ({ ...f, status: v, page: 1 }))}>
              {STATUSES.map(s => <Select.Option key={s} value={s}>{s}</Select.Option>)}
            </Select>
          </Col>
          <Col xs={12} sm={6} md={4}>
            <Select placeholder="Priority" allowClear style={{ width: '100%' }}
              onChange={(v) => setFilters(f => ({ ...f, priority: v, page: 1 }))}>
              {PRIORITIES.map(p => <Select.Option key={p} value={p}>{p}</Select.Option>)}
            </Select>
          </Col>
        </Row>
        <Table
          dataSource={data.items}
          columns={columns}
          rowKey="id"
          loading={loading}
          scroll={{ x: 900 }}
          pagination={{
            current: data.page,
            pageSize: data.pageSize,
            total: data.totalCount,
            onChange: (page) => setFilters(f => ({ ...f, page })),
            showTotal: (total) => `Total ${total} items`,
          }}
          onRow={(record) => ({ onClick: () => navigate(`/issues/${record.id}`), style: { cursor: 'pointer' } })}
        />
      </Card>
    </div>
  );
};

export default IssueList;
