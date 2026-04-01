import React, { useEffect, useState } from 'react';
import { Card, Tag, Typography, Descriptions, Timeline, Button, Select, Input, Space, message, Modal, Upload, Image, Row, Col, Divider, Spin } from 'antd';
import { ArrowLeftOutlined, UploadOutlined, UserOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { useAuth } from '../../contexts/AuthContext';
import { issueApi, fileApi, userApi } from '../../services/api';
import type { Issue, User } from '../../types';
import { STATUS_COLORS, PRIORITY_COLORS, SLA_COLORS, STATUS_LABELS } from '../../types';

dayjs.extend(relativeTime);
const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

const IssueDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser, hasRole } = useAuth();
  const [issue, setIssue] = useState<Issue | null>(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [devs, setDevs] = useState<User[]>([]);
  const [testers, setTesters] = useState<User[]>([]);

  useEffect(() => {
    loadIssue();
    if (hasRole('Admin', 'Lead')) {
      userApi.getByRole('Dev').then(r => setDevs(r.data));
      userApi.getByRole('Tester').then(r => setTesters(r.data));
    }
  }, [id]);

  const loadIssue = async () => {
    try {
      const res = await issueApi.getById(Number(id));
      setIssue(res.data);
    } finally {
      setLoading(false);
    }
  };

  const handleAssign = async (devId: number) => {
    await issueApi.assign(Number(id), devId);
    message.success('Developer assigned');
    loadIssue();
  };

  const handleAssignTester = async (testerId: number) => {
    await issueApi.assignTester(Number(id), testerId);
    message.success('Tester assigned');
    loadIssue();
  };

  const handleStatusChange = async (newStatus: string, actionLabel: string) => {
    let inputComment = '';
    Modal.confirm({
      title: actionLabel,
      content: (
        <div>
          <div style={{ marginBottom: 8 }}>
            <Text type="secondary">
              Status: <Tag color={STATUS_COLORS[issue!.status]}>{STATUS_LABELS[issue!.status] || issue!.status}</Tag>
              {' → '}
              <Tag color={STATUS_COLORS[newStatus]}>{STATUS_LABELS[newStatus] || newStatus}</Tag>
            </Text>
          </div>
          <TextArea
            placeholder="Add a comment (optional)"
            onChange={(e) => { inputComment = e.target.value; }}
            rows={3}
          />
        </div>
      ),
      okText: 'Confirm',
      cancelText: 'Cancel',
      onOk: async () => {
        await issueApi.updateStatus(Number(id), newStatus, inputComment);
        message.success('Status updated');
        loadIssue();
      },
    });
  };

  const handleComment = async () => {
    if (!comment.trim()) return;
    await issueApi.addComment(Number(id), comment);
    setComment('');
    message.success('Comment added');
    loadIssue();
  };

  const handleUpload = async (file: File) => {
    const formData = new FormData();
    formData.append('files', file);
    await fileApi.upload(Number(id), formData);
    message.success('File uploaded');
    loadIssue();
    return false;
  };

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;
  if (!issue) return <div>Issue not found</div>;

  const getAvailableActions = (): { status: string; label: string; type?: 'primary' | 'default'; danger?: boolean }[] => {
    const role = currentUser?.role;
    const s = issue.status;
    const actions: { status: string; label: string; type?: 'primary' | 'default'; danger?: boolean }[] = [];

    if (role === 'Admin') {
      if (s !== 'Assigned') actions.push({ status: 'Assigned', label: 'Assign to Dev' });
      if (s !== 'InProgress') actions.push({ status: 'InProgress', label: 'Start Working' });
      if (s !== 'Testing') actions.push({ status: 'Testing', label: 'Send to Tester' });
      if (s !== 'Review') actions.push({ status: 'Review', label: 'Send to Lead Review' });
      if (s !== 'UserTesting') actions.push({ status: 'UserTesting', label: 'Send to User Test' });
      if (s !== 'Closed') actions.push({ status: 'Closed', label: 'Close Issue' });
      if (s !== 'Reopened' && s !== 'Open') actions.push({ status: 'Reopened', label: 'Reopen', danger: true });
      return actions;
    }

    if (role === 'Dev' && issue.assignedTo === currentUser?.id) {
      if (s === 'Assigned' || s === 'Reopened') {
        actions.push({ status: 'InProgress', label: 'Start Working', type: 'primary' });
      }
      if (s === 'InProgress') {
        actions.push({ status: 'Testing', label: 'Send to Tester', type: 'primary' });
      }
    }

    if (role === 'Tester' && issue.testedBy === currentUser?.id) {
      if (s === 'Testing') {
        actions.push({ status: 'Review', label: 'Test Passed - Send to Lead Review', type: 'primary' });
        actions.push({ status: 'Reopened', label: 'Test Failed - Send back to Dev', danger: true });
      }
      if (s === 'Open' || s === 'Assigned' || s === 'Resolved' || s === 'Reopened') {
        actions.push({ status: 'Testing', label: 'Start Testing', type: 'primary' });
      }
    }

    if (role === 'Lead') {
      if (s === 'Open' || s === 'Reopened') {
        actions.push({ status: 'Assigned', label: 'Assign to Dev', type: 'primary' });
      }
      if (s === 'Review') {
        actions.push({ status: 'UserTesting', label: 'Send to User Test', type: 'primary' });
        actions.push({ status: 'Assigned', label: 'Send back to Dev', danger: true });
        actions.push({ status: 'Testing', label: 'Send back to Tester', danger: true });
      }
      if (s === 'Resolved') {
        actions.push({ status: 'Testing', label: 'Send to Tester', type: 'primary' });
      }
      if (s === 'UserTesting') {
        actions.push({ status: 'Closed', label: 'Close Issue', type: 'primary' });
        actions.push({ status: 'Assigned', label: 'Send back to Dev', danger: true });
      }
      if (!['Open', 'Reopened', 'Review', 'Resolved', 'UserTesting', 'Closed'].includes(s)) {
        if (s !== 'Testing') actions.push({ status: 'Testing', label: 'Send to Tester' });
        actions.push({ status: 'Reopened', label: 'Reopen', danger: true });
      }
    }

    if (role === 'User' && issue.reportedBy === currentUser?.id) {
      if (s === 'UserTesting') {
        actions.push({ status: 'Review', label: 'UAT Passed - Send to Lead', type: 'primary' });
        actions.push({ status: 'Review', label: 'UAT Failed - Send to Lead', danger: true });
      }
    }

    return actions;
  };

  // Sort comments by time ascending (oldest first)
  const sortedComments = [...issue.comments].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  // Sort history by time ascending (oldest first, newest at bottom)
  const sortedHistory = [...issue.history].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  return (
    <div>
      <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/issues')} style={{ marginBottom: 16 }}>
        Back to Issues
      </Button>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card>
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <Title level={4} style={{ margin: 0 }}>#{issue.id} - {issue.title}</Title>
                <Space>
                  <Tag color={PRIORITY_COLORS[issue.priority]}>{issue.priority}</Tag>
                  <Tag color={STATUS_COLORS[issue.status]}>{STATUS_LABELS[issue.status] || issue.status}</Tag>
                  {issue.slaStatus !== 'N/A' && <Tag color={SLA_COLORS[issue.slaStatus]}>SLA: {issue.slaStatus}</Tag>}
                </Space>
              </div>

              <Descriptions column={{ xs: 1, sm: 2 }} size="small" bordered>
                <Descriptions.Item label="Application">{issue.applicationName}</Descriptions.Item>
                <Descriptions.Item label="Reporter">{issue.reporterName}</Descriptions.Item>
                <Descriptions.Item label="Assignee">{issue.assigneeName || '-'}</Descriptions.Item>
                <Descriptions.Item label="Tester">{issue.testerName || '-'}</Descriptions.Item>
                <Descriptions.Item label="Created">{dayjs(issue.createdAt).format('DD/MM/YYYY HH:mm')}</Descriptions.Item>
                <Descriptions.Item label="SLA Deadline">
                  {issue.slaDeadline ? dayjs(issue.slaDeadline).format('DD/MM/YYYY HH:mm') : '-'}
                </Descriptions.Item>
                {issue.resolvedAt && <Descriptions.Item label="Resolved">{dayjs(issue.resolvedAt).format('DD/MM/YYYY HH:mm')}</Descriptions.Item>}
                {issue.closedAt && <Descriptions.Item label="Closed">{dayjs(issue.closedAt).format('DD/MM/YYYY HH:mm')}</Descriptions.Item>}
              </Descriptions>

              {issue.description && (
                <>
                  <Divider orientationMargin={0}>Description</Divider>
                  <Paragraph style={{ whiteSpace: 'pre-wrap' }}>{issue.description}</Paragraph>
                </>
              )}

              {issue.attachments.length > 0 && (
                <>
                  <Divider orientationMargin={0}>Attachments</Divider>
                  <Row gutter={[8, 8]}>
                    {issue.attachments.map(att => (
                      <Col key={att.id}>
                        {att.contentType?.startsWith('image/') ? (
                          <Image src={fileApi.getImageUrl(att.id)} width={150} height={150} style={{ objectFit: 'cover', borderRadius: 8 }} />
                        ) : (
                          <a href={fileApi.downloadUrl(att.id)} target="_blank" rel="noopener noreferrer">
                            {att.fileName}
                          </a>
                        )}
                      </Col>
                    ))}
                  </Row>
                </>
              )}

              <Upload beforeUpload={handleUpload} showUploadList={false}>
                <Button icon={<UploadOutlined />}>Upload Attachment</Button>
              </Upload>
            </Space>
          </Card>

          {/* Comments - sorted oldest first */}
          <Card title={`Comments (${sortedComments.length})`} style={{ marginTop: 16 }}>
            {sortedComments.map(c => (
              <div key={c.id} style={{ marginBottom: 12, padding: 12, background: '#f5f5f5', borderRadius: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text strong><UserOutlined /> {c.userName}</Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {dayjs(c.createdAt).format('DD/MM/YYYY HH:mm')} ({dayjs(c.createdAt).fromNow()})
                  </Text>
                </div>
                <Paragraph style={{ margin: '8px 0 0', whiteSpace: 'pre-wrap' }}>{c.comment}</Paragraph>
              </div>
            ))}
            <div style={{ marginTop: 12 }}>
              <TextArea value={comment} onChange={e => setComment(e.target.value)} placeholder="Add a comment..." rows={3} />
              <Button type="primary" onClick={handleComment} style={{ marginTop: 8 }}>
                Send Comment
              </Button>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          {/* Actions */}
          <Card title="Actions" size="small">
            {/* Debug info - remove after fixing */}
            <div style={{ fontSize: 11, color: '#999', marginBottom: 8 }}>
              role={currentUser?.role}, userId={currentUser?.id} ({typeof currentUser?.id}),
              testedBy={issue.testedBy} ({typeof issue.testedBy}),
              assignedTo={issue.assignedTo} ({typeof issue.assignedTo}),
              status={issue.status},
              match={String(issue.testedBy === currentUser?.id)}
            </div>
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
              {hasRole('Admin', 'Lead') && (
                <div>
                  <Text strong>Assign Developer</Text>
                  <Select placeholder="Select developer" style={{ width: '100%', marginTop: 4 }} value={issue.assignedTo || undefined}
                    onChange={handleAssign}>
                    {devs.map(d => <Select.Option key={d.id} value={d.id}>{d.fullName}</Select.Option>)}
                  </Select>
                </div>
              )}

              {hasRole('Admin', 'Lead') && (
                <div>
                  <Text strong>Assign Tester</Text>
                  <Select placeholder="Select tester" style={{ width: '100%', marginTop: 4 }} value={issue.testedBy || undefined}
                    onChange={handleAssignTester}>
                    {testers.map(t => <Select.Option key={t.id} value={t.id}>{t.fullName}</Select.Option>)}
                  </Select>
                </div>
              )}

              {getAvailableActions().length > 0 && (
                <div>
                  <Text strong>Change Status</Text>
                  <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {getAvailableActions().map((a, idx) => (
                      <Button key={`${a.status}-${idx}`} block
                        type={a.type || 'default'}
                        danger={a.danger}
                        onClick={() => handleStatusChange(a.status, a.label)}>
                        {a.label}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </Space>
          </Card>

          {/* History - sorted oldest first */}
          <Card title="History" size="small" style={{ marginTop: 16 }}>
            <Timeline
              items={sortedHistory.map(h => ({
                color: STATUS_COLORS[h.newStatus] || 'gray',
                children: (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text strong>{h.userName}</Text>
                    </div>
                    <div style={{ margin: '4px 0' }}>
                      {h.oldStatus && <Tag color={STATUS_COLORS[h.oldStatus]}>{STATUS_LABELS[h.oldStatus] || h.oldStatus}</Tag>}
                      {h.oldStatus && ' → '}
                      <Tag color={STATUS_COLORS[h.newStatus]}>{STATUS_LABELS[h.newStatus] || h.newStatus}</Tag>
                    </div>
                    {h.comment && <Paragraph style={{ margin: '4px 0', fontSize: 13, whiteSpace: 'pre-wrap' }}>{h.comment}</Paragraph>}
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      <ClockCircleOutlined /> {dayjs(h.createdAt).format('DD/MM/YYYY HH:mm')} ({dayjs(h.createdAt).fromNow()})
                    </Text>
                  </div>
                ),
              }))}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default IssueDetail;
