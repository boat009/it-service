import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, Typography, Spin } from 'antd';
import {
  BugOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  WarningOutlined,
  SyncOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { issueApi } from '../../services/api';
import type { Dashboard } from '../../types';
import { STATUS_COLORS, PRIORITY_COLORS, SLA_COLORS } from '../../types';

const { Title } = Typography;

const DashboardPage: React.FC = () => {
  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const res = await issueApi.getDashboard();
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;
  if (!data) return null;

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 60,
      render: (id: number) => <a onClick={() => navigate(`/issues/${id}`)}>#{id}</a>,
    },
    { title: 'Title', dataIndex: 'title', ellipsis: true },
    { title: 'Application', dataIndex: 'applicationName', width: 140 },
    {
      title: 'Priority',
      dataIndex: 'priority',
      width: 100,
      render: (p: string) => <Tag color={PRIORITY_COLORS[p]}>{p}</Tag>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      width: 110,
      render: (s: string) => <Tag color={STATUS_COLORS[s]}>{s}</Tag>,
    },
    {
      title: 'SLA',
      dataIndex: 'slaStatus',
      width: 100,
      render: (s: string) => <Tag color={SLA_COLORS[s]}>{s}</Tag>,
    },
    { title: 'Reporter', dataIndex: 'reporterName', width: 130 },
  ];

  return (
    <div>
      <Title level={4}>Dashboard</Title>
      <Row gutter={[16, 16]}>
        <Col xs={12} sm={8} lg={4}>
          <Card><Statistic title="Total" value={data.totalIssues} prefix={<BugOutlined />} /></Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card><Statistic title="Open" value={data.openIssues} prefix={<ExclamationCircleOutlined />} valueStyle={{ color: '#1890ff' }} /></Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card><Statistic title="In Progress" value={data.inProgressIssues} prefix={<SyncOutlined />} valueStyle={{ color: '#fa8c16' }} /></Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card><Statistic title="Resolved" value={data.resolvedIssues} prefix={<ClockCircleOutlined />} valueStyle={{ color: '#13c2c2' }} /></Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card><Statistic title="Closed" value={data.closedIssues} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#52c41a' }} /></Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card><Statistic title="SLA Breached" value={data.slaBreached} prefix={<WarningOutlined />} valueStyle={{ color: '#f5222d' }} /></Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={16}>
          <Card title="Recent Issues">
            <Table
              dataSource={data.recentIssues}
              columns={columns}
              rowKey="id"
              pagination={false}
              size="small"
              scroll={{ x: 700 }}
            />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="By Application">
            {data.byApplication.map((app) => (
              <Card key={app.applicationId} size="small" style={{ marginBottom: 8 }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>{app.applicationName}</div>
                <Row gutter={8}>
                  <Col span={6}><Statistic title="Total" value={app.total} valueStyle={{ fontSize: 16 }} /></Col>
                  <Col span={6}><Statistic title="Open" value={app.open} valueStyle={{ fontSize: 16, color: '#1890ff' }} /></Col>
                  <Col span={6}><Statistic title="WIP" value={app.inProgress} valueStyle={{ fontSize: 16, color: '#fa8c16' }} /></Col>
                  <Col span={6}><Statistic title="Done" value={app.closed} valueStyle={{ fontSize: 16, color: '#52c41a' }} /></Col>
                </Row>
              </Card>
            ))}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DashboardPage;
