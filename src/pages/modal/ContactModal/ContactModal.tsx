import "./ContactModal.scss";
import { Form, Input, Modal, Select } from "antd";
import { Snowflake } from "lucide-react";
import type { Contact } from "../../../models/contact.model";
import { useEffect, useState } from "react";
import { apiService } from "../../../services/api.service";
import type { Client } from "../../../models/client.model";
import { examples } from "../../../utils/feedback-examples";

interface ContactModalProps {
  open: boolean;
  onCancel: () => void;
  contactData: Contact | null;
  clientData: Client | null;
}

interface ContactFormValues {
  contact_type: string;
  contact_date: string;
  result: string;
  feedback: string;
  interest_status_after: string;
}

// ✅ Helper para extrair o valor do status (objeto ou string)
const getInterestValue = (status: any): string | undefined => {
  if (!status) return undefined;
  return typeof status === "object" ? status.value : status;
};

export default function ContactModal({
  open,
  onCancel,
  contactData,
  clientData,
}: ContactModalProps) {
  const [form] = Form.useForm<ContactFormValues>();
  const [confirmLoading, setConfirmLoading] = useState(false);
  const isEditing = !!contactData;

  // ✅ Verifica se o contato já estava "Sem interesse" antes desta edição
  const wasAlreadyNoInterest =
    isEditing &&
    getInterestValue(contactData?.interest_status_after) === "no_interest";

  useEffect(() => {
    if (!open) {
      return;
    }
    if (contactData) {
      form.setFieldsValue({
        contact_type:
          contactData.contact_type.value ??
          contactData.contact_type ??
          undefined,
        contact_date: contactData.contact_date,
        result: contactData.result.value ?? contactData.result ?? undefined,
        feedback: contactData.feedback ?? "",
        interest_status_after:
          contactData.interest_status_after.value ??
          contactData.interest_status_after ??
          undefined,
      });
    } else {
      form.resetFields();
    }
  }, [open, contactData]);

  // ✅ Submit extraído para ser chamado diretamente ou após o confirm
  const submitContact = async (values: ContactFormValues) => {
    const payload = { ...values };

    setConfirmLoading(true);

    if (!clientData?.id) {
      alert("Cliente não encontrado.");
      setConfirmLoading(false);
      return;
    }

    try {
      if (isEditing) {
        if (!contactData?.id) {
          alert("Erro ao editar contato.");
          return;
        }
        // ✅ CORRIGIDO: passar contactData.id (não clientData.id)
        const response = await apiService.updateContact(
          contactData.id,
          payload,
        );
        console.log(response);
        alert("Contato editado com sucesso.");
      } else {
        const response = await apiService.createContact(clientData.id, payload);
        console.log(response);
        alert("Contato cadastrado com sucesso.");
      }
      onCancel();
    } catch (error) {
      console.error("Erro ao salvar contato:", error);
      alert("Erro ao salvar contato.");
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleFinish = async (values: ContactFormValues) => {
    // ✅ Se selecionou "Sem interesse" (e não estava assim antes), avisa sobre a Lista Fria
    if (
      values.interest_status_after === "no_interest" &&
      !wasAlreadyNoInterest
    ) {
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
          await submitContact(values);
        },
      });
      return;
    }

    await submitContact(values);
  };

  const handleCancel = () => {
    form.resetFields();
    onCancel();
  };

  return (
    <Modal
      title={isEditing ? "Editar Contato" : "Novo Contato"}
      open={open}
      onCancel={handleCancel}
      onOk={() => form.submit()}
      okText={isEditing ? "Salvar" : "Cadastrar"}
      confirmLoading={confirmLoading}
      cancelText="Cancelar"
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        requiredMark={false}
      >
        <Form.Item
          style={{ marginBottom: 0 }}
          label="Tipo de Contato"
          name="contact_type"
          rules={[
            {
              required: true,
              message: "Selecione um tipo de contato",
            },
          ]}
        >
          <Select
            placeholder="Selecione um tipo de contato"
            allowClear
            options={[
              { value: "call", label: "Ligação" },
              { value: "whatsapp", label: "Whatsapp" },
              { value: "meeting", label: "Reunião" },
              { value: "email", label: "E-mail" },
              { value: "other", label: "Outro" },
            ]}
          ></Select>
        </Form.Item>

        <Form.Item
          style={{ marginBottom: 0 }}
          label="Data do Contato"
          name="contact_date"
          rules={[
            {
              required: true,
              message: "Selecione uma data",
            },
          ]}
        >
          <Input type="date" />
        </Form.Item>

        <Form.Item
          style={{ marginBottom: 0 }}
          label="Resultado do Contato"
          name="result"
          rules={[
            {
              required: true,
              message: "Selecione um resultado",
            },
          ]}
        >
          <Select
            placeholder="Selecione um resultado"
            allowClear
            options={[
              { value: "answered", label: "Atendeu" },
              { value: "not_answered", label: "Não Atendeu" },
              { value: "call_later", label: "Retornar depois" },
              { value: "visit_scheduled", label: "Visita Agendada" },
              { value: "closed_deal", label: "Negócio fechado" },
            ]}
          ></Select>
        </Form.Item>

        <Form.Item style={{ marginBottom: 0 }} label="Feedback" name="feedback">
          <Input.TextArea />
        </Form.Item>

        <div className="exemplos">
          {examples.map((example: string, index: number) => (
            <div
              key={index}
              className="exemplo"
              onClick={() => form.setFieldValue("feedback", example)}
            >
              <p>{example}</p>
            </div>
          ))}
        </div>

        <Form.Item
          style={{ marginBottom: 0 }}
          label="Status do Interesse"
          name="interest_status_after"
          rules={[
            {
              required: true,
              message: "Selecione um status",
            },
          ]}
        >
          <Select
            placeholder="Selecione um status"
            allowClear
            options={[
              { label: "Muito interessado", value: "very_interested" },
              { label: "Interesse moderado", value: "moderated_interest" },
              { label: "Pouco interesse", value: "low_interest" },
              { label: "Sem interesse", value: "no_interest" },
              { label: "Negócio fechado", value: "closed_deal" },
            ]}
          ></Select>
        </Form.Item>
      </Form>
    </Modal>
  );
}
