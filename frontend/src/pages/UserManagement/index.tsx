import React, { useEffect, useState } from 'react';
import { Table, Card, Button, Modal, Form, Input, Select, Switch, Typography, message, Tag, Space } from 'antd';
import { PlusOutlined, EditOutlined } from '@ant-design/icons';
import { userApi } from '../../services/api';
import type { User } from '../../types';
import { ROLES } from '../../types';

const { Title } = Typography;

const ROLE_COLORS: Record<string, string> = {
  Admin: 'red',
  Lead: 'purple',
  Dev: 'blue',
  Tester: 'green',
  User: 'default',
};

const UserManagementPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form] = Form.useForm();

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await userApi.getAll();
      setUsers(res.data);
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditingId(null);
    form.resetFields();
    form.setFieldsValue({ role: 'User', isActive: true });
    setModal(true);
  };

  const openEdit = (user: User) => {
    setEditingId(user.id);
    form.setFieldsValue({ ...user, password: '' });
    setModal(true);
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    if (editingId) {
      if (!values.password) delete values.password;
      await userApi.update(editingId, values);
      message.success('User updated');
    } else {
      await userApi.create(values);
      message.success('User created');
    }
    setModal(false);
    loadUsers();
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    { title: 'Username', dataIndex: 'username' },
    { title: 'Full Name', dataIndex: 'fullName' },
    { title: 'Email', dataIndex: 'email' },
    {
      title: 'Role', dataIndex: 'role', width: 100,
      render: (r: string) => <Tag color={ROLE_COLORS[r]}>{r}</Tag>,
    },
    {
      title: 'Active', dataIndex: 'isActive', width: 80,
      render: (v: boolean) => <Switch checked={v} disabled size="small" />,
    },
    {
      title: 'Action', width: 80,
      render: (_: any, record: User) => (
        <Button icon={<EditOutlined />} size="small" onClick={() => openEdit(record)} />
      ),
    },
  ];

  return (
    <div>
      <Space style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>User Management</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Add User</Button>
      </Space>
      <Card>
        <Table dataSource={users} columns={columns} rowKey="id" loading={loading} />
      </Card>
      <Modal title={editingId ? 'Edit User' : 'Add User'} open={modal}
        onOk={handleSubmit} onCancel={() => setModal(false)}>
        <Form form={form} layout="vertical">
          <Form.Item name="username" label="Username" rules={[{ required: !editingId, message: 'Required' }]}>
            <Input disabled={!!editingId} />
          </Form.Item>
          <Form.Item name="password" label={editingId ? 'New Password (leave blank to keep)' : 'Password'}
            rules={editingId ? [] : [{ required: true }]}>
            <Input.Password />
          </Form.Item>
          <Form.Item name="fullName" label="Full Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="Email">
            <Input type="email" />
          </Form.Item>
          <Form.Item name="role" label="Role" rules={[{ required: true }]}>
            <Select>
              {ROLES.map(r => <Select.Option key={r} value={r}>{r}</Select.Option>)}
            </Select>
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

export default UserManagementPage;
