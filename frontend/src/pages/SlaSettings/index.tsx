import React, { useEffect, useState } from 'react';
import { Table, Card, Button, Modal, Form, Select, InputNumber, Typography, message, Tag, Space, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { slaApi, appApi } from '../../services/api';
import type { SlaConfig, Application } from '../../types';
import { PRIORITIES, PRIORITY_COLORS } from '../../types';

const { Title } = Typography;

const SlaSettingsPage: React.FC = () => {
  const [slas, setSlas] = useState<SlaConfig[]>([]);
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [slaRes, appRes] = await Promise.all([slaApi.getAll(), appApi.getActive()]);
      setSlas(slaRes.data);
      setApps(appRes.data);
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditingId(null);
    form.resetFields();
    setModal(true);
  };

  const openEdit = (sla: SlaConfig) => {
    setEditingId(sla.id);
    form.setFieldsValue(sla);
    setModal(true);
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    if (editingId) {
      await slaApi.update(editingId, values);
      message.success('SLA updated');
    } else {
      await slaApi.create(values);
      message.success('SLA created');
    }
    setModal(false);
    loadData();
  };

  const handleDelete = async (id: number) => {
    await slaApi.delete(id);
    message.success('SLA deleted');
    loadData();
  };

  const columns = [
    { title: 'Application', dataIndex: 'applicationName' },
    {
      title: 'Priority', dataIndex: 'priority',
      render: (p: string) => <Tag color={PRIORITY_COLORS[p]}>{p}</Tag>,
    },
    { title: 'Response (hrs)', dataIndex: 'responseHours', width: 120 },
    { title: 'Resolution (hrs)', dataIndex: 'resolutionHours', width: 130 },
    {
      title: 'Action', width: 100,
      render: (_: any, record: SlaConfig) => (
        <Space>
          <Button icon={<EditOutlined />} size="small" onClick={() => openEdit(record)} />
          <Popconfirm title="Delete this SLA?" onConfirm={() => handleDelete(record.id)}>
            <Button icon={<DeleteOutlined />} size="small" danger />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>SLA Settings</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Add SLA</Button>
      </Space>
      <Card>
        <Table dataSource={slas} columns={columns} rowKey="id" loading={loading} />
      </Card>
      <Modal title={editingId ? 'Edit SLA' : 'Add SLA'} open={modal}
        onOk={handleSubmit} onCancel={() => setModal(false)}>
        <Form form={form} layout="vertical">
          {!editingId && (
            <>
              <Form.Item name="applicationId" label="Application" rules={[{ required: true }]}>
                <Select placeholder="Select application">
                  {apps.map(a => <Select.Option key={a.id} value={a.id}>{a.name}</Select.Option>)}
                </Select>
              </Form.Item>
              <Form.Item name="priority" label="Priority" rules={[{ required: true }]}>
                <Select placeholder="Select priority">
                  {PRIORITIES.map(p => <Select.Option key={p} value={p}>{p}</Select.Option>)}
                </Select>
              </Form.Item>
            </>
          )}
          <Form.Item name="responseHours" label="Response Time (hours)" rules={[{ required: true }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="resolutionHours" label="Resolution Time (hours)" rules={[{ required: true }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default SlaSettingsPage;
