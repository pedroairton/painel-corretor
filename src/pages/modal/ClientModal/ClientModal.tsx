import "./ClientModal.scss";
import { useEffect, useState } from "react";
import { Form, Input, InputNumber, Modal, Select, Switch } from "antd";
import { Snowflake } from "lucide-react";
import type { Client } from "../../../models/client.model";
import { apiService } from "../../../services/api.service";

interface ClientModalProps {
  open: boolean;
  onCancel: () => void;
  clientData: Client | null;
}

interface ClientFormValues {
  name: string;
  phone: string;
  email?: string;
  income?: number;
  birth_date?: string;
  needs?: string;
  has_property: boolean;
  marital_status?: string;
  has_children: boolean;
  notes?: string;
  interest_status: string;
  priority: number;
}

const formatPhone = (value: string): string => {
  const numbers = value.replace(/\D/g, "").slice(0, 11);
  if (numbers.length <= 2) {
    return numbers.length ? `(${numbers}` : "";
  }
  if (numbers.length <= 7) {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
  }
  return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
};

const parseCurrency = (value?: string | number): number | undefined => {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }
  if (typeof value === "number") {
    return value;
  }
  const normalized = value
    .replace(/\s/g, "")
    .replace("R$", "")
    .replace(/\./g, "")
    .replace(",", ".");
  const number = Number(normalized);
  return Number.isNaN(number) ? undefined : number;
};

const formatCurrency = (value?: string | number): string => {
  if (value === undefined || value === null || value === "") {
    return "";
  }
  const number = typeof value === "number" ? value : parseCurrency(value);
  if (number === undefined) {
    return "";
  }
  return number.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

// ✅ Helper para extrair o valor do status (pode vir como objeto { value, label } ou string)
const getInterestValue = (status: any): string | undefined => {
  if (!status) return undefined;
  return typeof status === "object" ? status.value : status;
};

export default function ClientModal({
  open,
  onCancel,
  clientData,
}: ClientModalProps) {
  const [form] = Form.useForm<ClientFormValues>();
  const [confirmLoading, setConfirmLoading] = useState(false);
  const isEditing = !!clientData;

  // ✅ Verifica se o cliente já estava "Sem interesse" antes desta edição
  const wasAlreadyNoInterest =
    isEditing &&
    getInterestValue(clientData?.interest_status) === "no_interest";

  useEffect(() => {
    if (!open) {
      return;
    }
    if (clientData) {
      form.setFieldsValue({
        name: clientData.name ?? "",
        phone: formatPhone(clientData.phone ?? ""),
        email: clientData.email ?? "",
        income: clientData.income ?? undefined,
        birth_date: clientData.birth_date ?? "",
        needs: clientData.needs ?? "",
        has_property: clientData.has_property ?? false,
        marital_status: clientData.marital_status ?? undefined,
        has_children: clientData.has_children ?? false,
        notes: clientData.notes ?? "",
        interest_status:
          clientData.interest_status?.value ??
          clientData.interest_status ??
          undefined,
        priority: clientData.priority ? Number(clientData.priority) : 1,
      });
    } else {
      form.resetFields();
      form.setFieldsValue({
        has_property: false,
        has_children: false,
        priority: 1,
      });
    }
  }, [clientData, open, form]);

  // ✅ Submit extraído para ser chamado diretamente ou após o confirm
  const submitClient = async (values: ClientFormValues) => {
    const payload = {
      ...values,
      phone: values.phone.replace(/\D/g, ""),
      income: values.income !== null ? values.income : undefined,
    };

    setConfirmLoading(true);

    try {
      if (isEditing) {
        if (!clientData?.id) {
          alert("Erro ao editar cliente.");
          return;
        }
        const response = await apiService.updateClient(clientData.id, payload);
        console.log(response);
        alert("Cliente editado com sucesso.");
      } else {
        const response = await apiService.createClient(payload);
        console.log(response);
        alert("Cliente cadastrado com sucesso.");
      }
      onCancel();
    } catch (error) {
      console.error("Erro ao salvar cliente:", error);
      alert("Erro ao salvar cliente.");
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleFinish = async (values: ClientFormValues) => {
    // ✅ Se selecionou "Sem interesse" (e não estava assim antes), avisa sobre a Lista Fria
    if (values.interest_status === "no_interest" && !wasAlreadyNoInterest) {
      Modal.confirm({
        title: "Transferir para a Lista Fria",
        className: "modal-lista-fria",
        icon: <Snowflake size={22} color="#0f6b6f" />,
        content:
          "O status de interesse foi definido como “Sem interesse”. Ao confirmar, este cliente será transferido para a Lista Fria. Deseja continuar?",
        okText: "Confirmar",
        cancelText: "Cancelar",
        okButtonProps: {
          style: { backgroundColor: "#143e2e", borderColor: "#143e2e" },
        },
        onOk: async () => {
          await submitClient(values);
        },
      });
      return;
    }

    await submitClient(values);
  };

  const handleCancel = () => {
    form.resetFields();
    onCancel();
  };

  return (
    <Modal
      title={isEditing ? "Editar Cliente" : "Novo Cliente"}
      open={open}
      onCancel={handleCancel}
      onOk={() => {
        form.submit();
      }}
      confirmLoading={confirmLoading}
      okText={isEditing ? "Salvar" : "Cadastrar"}
      cancelText="Cancelar"
      width={{
        xs: "90%",
        sm: "80%",
        md: "70%",
        lg: "60%",
        xl: "50%",
        xxl: "40%",
      }}
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        requiredMark={true}
      >
        <div className="grid">
          <Form.Item
            style={{ marginBottom: 0 }}
            label="Nome"
            name="name"
            rules={[
              {
                required: true,
                message: "Informe o nome do cliente.",
              },
            ]}
          >
            <Input placeholder="Nome" />
          </Form.Item>
          <Form.Item
            style={{ marginBottom: 0 }}
            label="Telefone"
            name="phone"
            rules={[
              {
                required: true,
                message: "Informe o telefone.",
              },
            ]}
          >
            <Input
              placeholder="(99) 99999-9999"
              maxLength={15}
              onChange={(event) => {
                const formatted = formatPhone(event.target.value);
                form.setFieldValue("phone", formatted);
              }}
            />
          </Form.Item>
        </div>
        <div className="grid">
          <Form.Item
            style={{ marginBottom: 0 }}
            label="E-mail"
            name="email"
            rules={[
              {
                type: "email",
                message: "Informe um e-mail válido.",
              },
            ]}
          >
            <Input type="email" placeholder="email@exemplo.com" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }} label="Renda" name="income">
            <InputNumber
              style={{ width: "100%" }}
              prefix="R$"
              placeholder="0,00"
              min={0}
              precision={2}
              decimalSeparator=","
              formatter={(value) => {
                if (value === undefined || value === null) {
                  return "";
                }
                return formatCurrency(value);
              }}
              parser={(displayValue: string | undefined) => {
                const value = parseCurrency(displayValue);
                return value ?? 0;
              }}
            />
          </Form.Item>
        </div>
        <div className="grid">
          <Form.Item
            style={{ marginBottom: 0 }}
            label="Data de nascimento"
            name="birth_date"
          >
            <Input type="date" />
          </Form.Item>
          <Form.Item
            style={{ marginBottom: 0 }}
            label="Possui imóvel?"
            name="has_property"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>
        </div>
        <Form.Item
          style={{ marginBottom: 0 }}
          label="Necessidades"
          name="needs"
        >
          <Input.TextArea
            placeholder="Descreva as necessidades do cliente"
            rows={3}
          />
        </Form.Item>
        <div className="grid">
          <Form.Item
            style={{ marginBottom: 0 }}
            label="Estado civil"
            name="marital_status"
          >
            <Select
              placeholder="Selecione o estado civil"
              allowClear
              options={[
                { label: "Solteiro", value: "single" },
                { label: "Casado", value: "married" },
                { label: "Divorciado", value: "divorced" },
                { label: "Viúvo", value: "widowed" },
                { label: "União Estável", value: "stable_union" },
              ]}
            />
          </Form.Item>
          <Form.Item
            style={{ marginBottom: 0 }}
            label="Possui filhos?"
            name="has_children"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>
        </div>
        <div className="grid">
          <Form.Item
            style={{ marginBottom: 0 }}
            label="Status de interesse"
            name="interest_status"
            rules={[
              {
                required: true,
                message: "Selecione o status de interesse.",
              },
            ]}
          >
            <Select
              placeholder="Selecione o status"
              options={[
                { label: "Muito interessado", value: "very_interested" },
                { label: "Interesse moderado", value: "moderated_interest" },
                { label: "Pouco interesse", value: "low_interest" },
                { label: "Sem interesse", value: "no_interest" },
                { label: "Negócio fechado", value: "closed_deal" },
              ]}
            />
          </Form.Item>
          <Form.Item
            style={{ marginBottom: 0 }}
            label="Prioridade"
            name="priority"
            rules={[
              {
                required: true,
                message: "Informe a prioridade.",
              },
            ]}
          >
            <Select
              options={[
                { label: "⭐", value: 1 },
                { label: "⭐⭐", value: 2 },
                { label: "⭐⭐⭐", value: 3 },
                { label: "⭐⭐⭐⭐", value: 4 },
                { label: "⭐⭐⭐⭐⭐", value: 5 },
              ]}
            />
          </Form.Item>
        </div>
        <Form.Item style={{ marginBottom: 0 }} label="Observações" name="notes">
          <Input.TextArea placeholder="Observações adicionais" rows={4} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
