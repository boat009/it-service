import React, { useEffect, useState } from 'react';
import { Table, Card, Button, Modal, Form, Input, Switch, Typography, message, Space } from 'antd';
import { PlusOutlined, EditOutlined } from '@ant-design/icons';
import { appApi } from '../../services/api';
import type { Application } from '../../types';

const { Title } = Typography;

const ApplicationsPage: React.FC = () => {
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form] = Form.useForm();

  useEffect(() => { loadApps(); }, []);

  const loadApps = async () => {
    setLoading(true);
    try {
      const res = await appApi.getAll();
      setApps(res.data);
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditingId(null);
    form.resetFields();
    setModal(true);
  };

  const openEdit = (app: Application) => {
    setEditingId(app.id);
    form.setFieldsValue(app);
    setModal(true);
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    if (editingId) {
      await appApi.update(editingId, values);
      message.success('Application updated');
    } else {
      await appApi.create(values);
      message.success('Application created');
    }
    setModal(false);
    loadApps();
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    { title: 'Name', dataIndex: 'name' },
    { title: 'Description', dataIndex: 'description', ellipsis: true },
    {
      title: 'Active', dataIndex: 'isActive', width: 80,
      render: (v: boolean) => <Switch checked={v} disabled size="small" />,
    },
    {
      title: 'Action', width: 80,
      render: (_: any, record: Application) => (
        <Button icon={<EditOutlined />} size="small" onClick={() => openEdit(record)} />
      ),
    },
  ];

  return (
    <div>
      <Space style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>Applications</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Add Application</Button>
      </Space>
      <Card>
        <Table dataSource={apps} columns={columns} rowKey="id" loading={loading} />
      </Card>
      <Modal title={editingId ? 'Edit Application' : 'Add Application'} open={modal}
        onOk={handleSubmit} onCancel={() => setModal(false)}>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={3} />
          </Form.Item>
          {editingId && (
            <Form.Item name="isActive" label="Active" valuePropName="checked">
              <Switch />
            </Form.Item>
          )}
        </Form>
      </Modal>
    </div>
  );
};

export default ApplicationsPage;
