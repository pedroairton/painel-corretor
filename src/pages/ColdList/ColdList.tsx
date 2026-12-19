import { Modal, Select } from "antd";
import "./ColdList.scss";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Flame,
  Pencil,
  Phone,
  PhoneCall,
  RotateCcw,
  Search,
  Snowflake,
  Trash,
  X,
} from "lucide-react";
import { apiService } from "../../services/api.service";
import { useEffect, useState } from "react";
import type { Client } from "../../models/client.model";
import type { Contact } from "../../models/contact.model";
import ClientModal from "../modal/ClientModal/ClientModal";
import ContactModal from "../modal/ContactModal/ContactModal";
import { maritalStatus } from "../../utils/marital-status";
import { Estrelas } from "../../components/Stars/Estrelas";
import Loading from "../../components/Loading/Loading";

export const ColdList = () => {
  const [search, setSearch] = useState("");
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState("");
  const [accordion, setAccordion] = useState<number | null>(null);
  const [selectedClient, setSelectedClient] = useState<Client | null>();

  // Modais reutilizados
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [client, setClient] = useState<Client | null>(null);
  const [contact, setContact] = useState<Contact | null>(null);

  // Modal de reativação
  const [isReactivateOpen, setIsReactivateOpen] = useState(false);
  const [reactivateTarget, setReactivateTarget] = useState<Client | null>(null);
  const [newStatus, setNewStatus] = useState<string>("low_interest");

  const formatarTelefone = (telefone: string) => {
    return telefone
      .replace(/\D/g, "")
      .replace(/(\d{2})(\d{4,5})(\d{4})/, "($1) $2-$3");
  };

  // ✅ Sempre busca apenas clientes "Sem interesse"
  const loadColdClients = async (searchValue: string = search) => {
    setAccordion(null);
    setLoading("clients");
    try {
      const response = await apiService.getClients({
        status: "no_interest",
        search: searchValue || undefined,
      }, false);
      setClients(response.data);
    } catch (error) {
      console.error(error);
      alert("Erro ao carregar a lista fria.");
    } finally {
      setLoading("");
    }
  };

  const loadContacts = async (clientId: number) => {
    setLoading("contacts");
    try {
      const response = await apiService.getClientContacts(clientId);
      setSelectedClient(response.data);
    } catch (error) {
      console.error(error);
      alert("Erro ao carregar contatos desse cliente.");
    } finally {
      setLoading("");
    }
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (value.length < 3 && value !== "") return;
    loadColdClients(value);
  };

  const deleteClient = async (id: number) => {
    if (!confirm("Tem certeza que deseja excluir esse cliente?")) return;
    try {
      await apiService.deleteClient(id);
      alert("Cliente excluído com sucesso.");
      loadColdClients();
    } catch (error) {
      console.error(error);
      alert("Erro ao excluir cliente.");
    }
  };

  // ✅ Reativação: tira o cliente da Lista Fria
  const openReactivate = (c: Client) => {
    setReactivateTarget(c);
    setNewStatus("low_interest");
    setIsReactivateOpen(true);
  };

  const confirmReactivate = async () => {
    if (!reactivateTarget?.id) return;
    try {
      await apiService.patchClient(reactivateTarget.id, {
        interest_status: newStatus,
      });
      alert(
        "Cliente reativado com sucesso! Ele voltou para o painel principal.",
      );
      setIsReactivateOpen(false);
      setReactivateTarget(null);
      loadColdClients();
    } catch (error) {
      console.error(error);
      alert("Erro ao reativar cliente.");
    }
  };

  useEffect(() => {
    loadColdClients("");
  }, []);

  return (
    <article className="page-cold-list">
      {/* ===== TOPO ===== */}
      <div className="topo">
        <div className="icon">
          <Snowflake size={32} color="white" />
        </div>
        <div className="info">
          <h1>Lista Fria</h1>
          <p>
            Clientes que ficaram sem interesse. Reaqueça o contato ou mantenha o
            histórico para futuras oportunidades.
          </p>
        </div>
        <div className="contador">
          <Snowflake size={18} />
          <span>
            {clients.length} cliente{clients.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {/* ===== FILTRO DE BUSCA ===== */}
      <div className="filtros">
        <div className="busca">
          <button
            className="btn-reset"
            onClick={() => {
              setSearch("");
              loadColdClients("");
            }}
          >
            <RotateCcw />
          </button>
          <div className="input">
            <Search strokeWidth={1.5} />
            <input
              type="text"
              name="busca"
              id="busca-fria"
              placeholder="Buscar por nome ou telefone"
              value={search}
              onInput={(e) => handleSearchChange(e.currentTarget.value)}
            />
          </div>
        </div>
      </div>

      {/* ===== TABELA ===== */}
      <div className="tabela">
        {loading === "clients" ? (
          <Loading />
        ) : clients.length > 0 ? (
          <div className="grid">
            <div className="topo-grid">
              <div className="linha">
                <span>Cliente</span>
                <span>Renda</span>
                <span>Contatos</span>
                <span>Prioridade</span>
                <span>Ações</span>
              </div>
            </div>
            <div className="itens-grid">
              {clients.map((coldClient: Client) => (
                <div className="item-grid" key={coldClient.id}>
                  <div className="linha">
                    <div className="cliente">
                      <h3>{coldClient.name}</h3>
                      <span
                        className={
                          coldClient.contacts_count === 0 ? "sem-contato" : ""
                        }
                      >
                        {formatarTelefone(coldClient.phone)} ·{" "}
                        {coldClient.contacts_count} contato(s)
                      </span>
                    </div>
                    <span>R$ {coldClient.income?.toLocaleString("pt-BR")}</span>
                    <span className="status-frio">
                      <Snowflake size={14} /> Sem interesse
                    </span>
                    <Estrelas
                      clientId={coldClient.id}
                      num={Number(coldClient.priority)}
                    />
                    <div className="acoes">
                      <button
                        className="btn-reativar"
                        onClick={() => openReactivate(coldClient)}
                      >
                        <Flame strokeWidth={1.5} />
                        Reativar
                      </button>
                      <div className="grupo-btns">
                        <button
                          className="btn-contato"
                          title="Registrar contato"
                          onClick={() => {
                            setIsContactModalOpen(true);
                            setContact(null);
                            setClient(coldClient);
                          }}
                        >
                          <PhoneCall strokeWidth={1.5} />
                        </button>
                        <button
                          className="btn-editar"
                          title="Editar cliente"
                          onClick={() => {
                            setIsClientModalOpen(true);
                            setClient(coldClient);
                          }}
                        >
                          <Pencil strokeWidth={1.5} />
                        </button>
                        <button
                          className="btn-excluir"
                          title="Excluir cliente"
                          onClick={() => deleteClient(coldClient.id)}
                        >
                          <Trash strokeWidth={1.5} />
                        </button>
                        <button
                          className="detalhes"
                          aria-label="Expand"
                          onClick={() => {
                            if (accordion === coldClient.id) setAccordion(null);
                            else {
                              setAccordion(coldClient.id);
                              loadContacts(coldClient.id);
                            }
                          }}
                        >
                          {accordion === coldClient.id ? (
                            <ChevronUp strokeWidth={1.5} />
                          ) : (
                            <ChevronDown strokeWidth={1.5} />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {accordion === coldClient.id ? (
                    <div className="linha-detalhes">
                      <div className="outras-infos">
                        <h4>Outras informações</h4>
                        <p className="necessidades">
                          <b>Necessidades:</b> {coldClient.needs}
                        </p>
                        <div className="itens">
                          <div className="item">
                            <span className="label-item">Estado civil</span>
                            <div className="checkbox">
                              {maritalStatus(
                                coldClient.marital_status as string,
                              )}
                            </div>
                          </div>
                          <div className="item">
                            <span className="label-item">Filhos?</span>
                            <div className="checkbox">
                              {coldClient.has_children ? (
                                <Check
                                  size={20}
                                  strokeWidth={4}
                                  color="green"
                                />
                              ) : (
                                <X size={20} strokeWidth={4} color="red" />
                              )}
                            </div>
                          </div>
                          <div className="item">
                            <span className="label-item">Imóvel?</span>
                            <div className="checkbox">
                              {coldClient.has_property ? (
                                <Check
                                  size={20}
                                  strokeWidth={4}
                                  color="green"
                                />
                              ) : (
                                <X size={20} strokeWidth={4} color="red" />
                              )}
                            </div>
                          </div>
                        </div>
                        <p className="observacoes">
                          <b>Observações:</b> {coldClient.notes}
                        </p>
                      </div>

                      <div className="historico">
                        <h4>Histórico de contato</h4>
                        <div className="contatos">
                          {loading === "contacts" ? (
                            <Loading />
                          ) : selectedClient?.contacts?.length ? (
                            selectedClient.contacts.map(
                              (contactItem: Contact) => (
                                <div
                                  className="item-contato"
                                  key={contactItem.id}
                                >
                                  <div className="topo-contato">
                                    <Phone size={20} />
                                    <span className="data-contato">
                                      {contactItem.contact_date
                                        .split("T")[0]
                                        .split("-")
                                        .reverse()
                                        .join("/")}
                                    </span>
                                    <span className="resultado-contato">
                                      · {contactItem.result.label}
                                    </span>
                                    <span
                                      className={`status-interesse ${contactItem.interest_status_after.value}`}
                                    >
                                      •{" "}
                                      {contactItem.interest_status_after.label}
                                    </span>
                                  </div>
                                  <p className="feedback-contato">
                                    {contactItem.feedback}
                                  </p>
                                </div>
                              ),
                            )
                          ) : (
                            <h2>Nenhum contato registrado</h2>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="vazio">
            <Snowflake size={48} strokeWidth={1} />
            <h2>Nenhum cliente na lista fria</h2>
            <p>Todos os seus clientes estão com algum nível de interesse. 🎉</p>
          </div>
        )}
      </div>

      {/* ===== MODAL DE REATIVAÇÃO ===== */}
      <Modal
        title={
          <span className="titulo-reativar">
            <Flame size={20} color="#0f6b6f" /> Reativar cliente
          </span>
        }
        open={isReactivateOpen}
        onCancel={() => setIsReactivateOpen(false)}
        onOk={confirmReactivate}
        okText="Reativar"
        cancelText="Cancelar"
        okButtonProps={{
          style: { backgroundColor: "#0f6b6f", borderColor: "#0f6b6f" },
        }}
        destroyOnHidden
      >
        <p style={{ marginBottom: "1rem" }}>
          O cliente <b>{reactivateTarget?.name}</b> sairá da Lista Fria e
          voltará para o painel principal. Selecione o novo status de interesse:
        </p>
        <Select
          style={{ width: "100%" }}
          value={newStatus}
          onChange={setNewStatus}
          options={[
            { value: "low_interest", label: "Pouco interesse" },
            { value: "moderated_interest", label: "Interesse moderado" },
            { value: "very_interested", label: "Muito interessado" },
          ]}
        />
      </Modal>

      {/* ===== MODAIS REUTILIZADOS ===== */}
      <ClientModal
        open={isClientModalOpen}
        onCancel={() => {
          setIsClientModalOpen(false);
          loadColdClients();
        }}
        clientData={client}
      />
      <ContactModal
        open={isContactModalOpen}
        onCancel={() => {
          setIsContactModalOpen(false);
          loadColdClients();
          if (accordion && client) loadContacts(client.id);
        }}
        contactData={contact}
        clientData={client}
      />
    </article>
  );
};

export default ColdList;
