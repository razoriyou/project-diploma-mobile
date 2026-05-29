// ─────────────────────────────────────────────────────────────────────────────
// components/LoginPage.tsx
//
// A class component that renders the login gate for the expense tracker.
// Uses Ant Design Form for validation and shows a simulated auth delay.
//
// Credentials come from public/credentials.txt — users paste them here.
// On success the component calls props.onLogin(), which lifts auth state
// up to App.tsx so the main tracker is rendered.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { Form, Input, Button, Card, Typography, Alert } from 'antd';
import type { FormInstance } from 'antd';
import type { LoginPageProps, LoginPageState } from '../types';

const { Title, Text } = Typography;

// ── Hardcoded credentials (match public/credentials.txt) ─────────────────────
const VALID_USERNAME = 'household_user';
const VALID_PASSWORD = 'Expense@2025';

// ── Fake auth delay in ms — gives the button a realistic "loading" feel ───────
const AUTH_DELAY_MS = 700;

class LoginPage extends React.Component<LoginPageProps, LoginPageState> {
  // Ref gives us imperative access to the antd Form instance (reset, validate…)
  private formRef = React.createRef<FormInstance>();

  // ── Constructor: initialise local state ────────────────────────────────────
  constructor(props: LoginPageProps) {
    super(props);
    this.state = {
      loading: false,
      error: '',
    };
  }

  // ── Lifecycle: componentDidMount ───────────────────────────────────────────
  // Runs once after the component is inserted into the DOM.
  // We use it to auto-focus the username field for better keyboard UX.
  componentDidMount(): void {
    // querySelector is safe here because the DOM is guaranteed to exist
    const usernameInput = document.querySelector<HTMLInputElement>('#login-username');
    if (usernameInput) usernameInput.focus();
  }

  // ── Lifecycle: componentDidUpdate ─────────────────────────────────────────
  // Runs after every re-render. We watch the error field: if it clears
  // while loading is false, we re-focus the username field so the user
  // can try again without clicking.
  componentDidUpdate(_prevProps: LoginPageProps, prevState: LoginPageState): void {
    const justCleared = prevState.error !== '' && this.state.error === '';
    if (justCleared && !this.state.loading) {
      const usernameInput = document.querySelector<HTMLInputElement>('#login-username');
      if (usernameInput) usernameInput.focus();
    }
  }

  // ── Lifecycle: componentWillUnmount ───────────────────────────────────────
  // Runs just before the component is removed from the DOM.
  // We reset the form to wipe the password from memory / the DOM.
  componentWillUnmount(): void {
    this.formRef.current?.resetFields();
  }

  // ── Arrow method: handleFinish ─────────────────────────────────────────────
  // Called by antd Form after it has run all validation rules and they passed.
  // We compare the submitted values against VALID_* constants and either
  // grant access or display an error.
  handleFinish = (values: { username: string; password: string }): void => {
    // Enter the loading state — disables the button and shows a spinner
    this.setState({ loading: true, error: '' });

    // Simulate a network round-trip before responding
    setTimeout(() => {
      if (
        values.username.trim() === VALID_USERNAME &&
        values.password === VALID_PASSWORD
      ) {
        // Persist auth flag for the session so a page refresh doesn't log out
        sessionStorage.setItem('hh_auth', '1');
        // Notify the parent (App.tsx) that login succeeded
        this.props.onLogin();
      } else {
        // Wrong credentials — surface the error and stop the spinner
        this.setState({
          loading: false,
          error: 'Неверный логин или пароль. Проверьте файл credentials.txt.',
        });
        // Also clear the password field so the user can type a new one
        this.formRef.current?.setFieldValue('password', '');
      }
    }, AUTH_DELAY_MS);
  };

  // ── Arrow method: clearError ───────────────────────────────────────────────
  // Attached to the Alert's onClose prop so the user can dismiss the error
  // message by clicking the ✕.
  clearError = (): void => {
    this.setState({ error: '' });
  };

  // ── render ─────────────────────────────────────────────────────────────────
  render(): React.ReactNode {
    const { loading, error } = this.state;

    return (
      <div style={pageStyles.page}>
        {/* ── Brand header ─────────────────────────────────────────────────── */}
        <div style={pageStyles.logoArea}>
          {/* App icon — uses Tabler icon class loaded via CDN in index.html */}
          <div style={pageStyles.iconBox}>
            <i className="ti ti-home-2" style={{ fontSize: 34, color: '#fff' }} aria-hidden="true" />
          </div>

          <Title level={3} style={{ color: '#fff', margin: '12px 0 4px', fontWeight: 600 }}>
            Учёт расходов
          </Title>

          <Text style={{ color: 'rgba(255,255,255,0.78)', fontSize: 14 }}>
            Семейный бюджет под контролем
          </Text>
        </div>

        {/* ── Login card ───────────────────────────────────────────────────── */}
        <Card style={pageStyles.card} bordered={false}>

          {/* Error alert — only rendered when error string is non-empty */}
          {error && (
            <Alert
              message={error}
              type="error"
              showIcon
              closable
              onClose={this.clearError}
              style={{ marginBottom: 16, borderRadius: 8 }}
            />
          )}

          {/*
            antd Form — handles:
              • required-field validation before calling onFinish
              • keyboard submit via Enter key
              • ref access for programmatic control (reset, setFieldValue)
          */}
          <Form
            ref={this.formRef}
            layout="vertical"
            onFinish={this.handleFinish}
            requiredMark={false}
            autoComplete="off"
          >
            {/* Username field */}
            <Form.Item
              label={<span style={{ fontSize: 13 }}>Логин</span>}
              name="username"
              rules={[{ required: true, message: 'Пожалуйста, введите логин' }]}
            >
              <Input
                id="login-username"
                size="large"
                placeholder="Ваш логин"
                autoComplete="username"
                prefix={
                  // Tabler icon as the input's leading adornment
                  <i className="ti ti-user" style={{ color: '#9B9B9B', fontSize: 16 }} aria-hidden="true" />
                }
                style={{ borderRadius: 8 }}
              />
            </Form.Item>

            {/* Password field — antd Input.Password adds show/hide toggle */}
            <Form.Item
              label={<span style={{ fontSize: 13 }}>Пароль</span>}
              name="password"
              rules={[{ required: true, message: 'Пожалуйста, введите пароль' }]}
              style={{ marginBottom: 8 }}
            >
              <Input.Password
                size="large"
                placeholder="Ваш пароль"
                autoComplete="current-password"
                prefix={
                  <i className="ti ti-lock" style={{ color: '#9B9B9B', fontSize: 16 }} aria-hidden="true" />
                }
                style={{ borderRadius: 8 }}
              />
            </Form.Item>

            {/* Submit button — type="primary" + htmlType="submit" wires it to the Form */}
            <Form.Item style={{ marginBottom: 0, marginTop: 16 }}>
              <Button
                type="primary"
                htmlType="submit"
                size="large"
                loading={loading}
                block
                style={pageStyles.submitBtn}
              >
                {loading ? 'Выполняется вход…' : 'Войти'}
              </Button>
            </Form.Item>
          </Form>

          {/* Hint — tells the user where to find their credentials */}
          <Text
            type="secondary"
            style={{
              display: 'block',
              textAlign: 'center',
              marginTop: 18,
              fontSize: 12,
              lineHeight: 1.6,
            }}
          >
            Данные для входа находятся в файле{' '}
            <Text code style={{ fontSize: 11 }}>
              credentials.txt
            </Text>
          </Text>
        </Card>

        {/* Version footer */}
        <Text style={{ color: 'rgba(255,255,255,0.45)', fontSize: 11, marginTop: 20 }}>
          Версия 1.0 · Дипломный проект
        </Text>
      </div>
    );
  }
}

// ── Inline style object ────────────────────────────────────────────────────────
// Kept close to the component to make it self-contained.
const pageStyles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    // Green gradient matches the primary brand colour defined in App.css
    background: 'linear-gradient(160deg, #1D9E75 0%, #085041 100%)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px 16px',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  logoArea: {
    textAlign: 'center',
    marginBottom: 28,
  },
  iconBox: {
    width: 72,
    height: 72,
    borderRadius: 18,
    background: 'rgba(255,255,255,0.18)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
  },
  card: {
    width: '100%',
    maxWidth: 390,
    borderRadius: 16,
    boxShadow: '0 12px 40px rgba(0,0,0,0.14)',
    padding: '8px 4px',
  },
  submitBtn: {
    background: '#1D9E75',
    borderColor: '#1D9E75',
    borderRadius: 10,
    height: 46,
    fontSize: 15,
    fontWeight: 500,
  },
};

export default LoginPage;
