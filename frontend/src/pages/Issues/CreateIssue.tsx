import React, { useEffect, useState } from 'react';
import { Form, Input, Select, Button, Card, Typography, Upload, message } from 'antd';
import { InboxOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { issueApi, appApi, fileApi } from '../../services/api';
import type { Application } from '../../types';
import { PRIORITIES } from '../../types';

const { Title } = Typography;
const { TextArea } = Input;
const { Dragger } = Upload;

const CreateIssue: React.FC = () => {
  const [form] = Form.useForm();
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(false);
  const [fileList, setFileList] = useState<any[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    appApi.getActive().then(res => setApps(res.data));
  }, []);

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      const res = await issueApi.create(values);
      const issueId = res.data.id;

      // Upload files if any
      if (fileList.length > 0) {
        const formData = new FormData();
        fileList.forEach(file => {
          formData.append('files', file.originFileObj);
        });
        await fileApi.upload(issueId, formData);
      }

      message.success('Issue created successfully');
      navigate(`/issues/${issueId}`);
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Failed to create issue');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Title level={4}>Report Issue</Title>
      <Card style={{ maxWidth: 800 }}>
        <Form form={form} layout="vertical" onFinish={onFinish}>
          <Form.Item name="applicationId" label="Application" rules={[{ required: true, message: 'Please select application' }]}>
            <Select placeholder="Select application">
              {apps.map(a => <Select.Option key={a.id} value={a.id}>{a.name}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="title" label="Title" rules={[{ required: true, message: 'Please enter title' }]}>
            <Input placeholder="Brief description of the issue" />
          </Form.Item>
          <Form.Item name="priority" label="Priority" initialValue="Medium" rules={[{ required: true }]}>
            <Select>
              {PRIORITIES.map(p => <Select.Option key={p} value={p}>{p}</Select.Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="description" label="Description">
            <TextArea rows={6} placeholder="Detailed description of the issue, steps to reproduce, expected vs actual behavior..." />
          </Form.Item>
          <Form.Item label="Attachments">
            <Dragger
              multiple
              beforeUpload={() => false}
              fileList={fileList}
              onChange={({ fileList }) => setFileList(fileList)}
              accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
            >
              <p className="ant-upload-drag-icon"><InboxOutlined /></p>
              <p className="ant-upload-text">Click or drag files to upload</p>
              <p className="ant-upload-hint">Support images, PDF, Word, Excel (max 10MB each)</p>
            </Dragger>
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} size="large">
              Submit Issue
            </Button>
            <Button style={{ marginLeft: 8 }} onClick={() => navigate('/issues')}>
              Cancel
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
};

export default CreateIssue;
