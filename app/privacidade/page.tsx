import Link from "next/link";

// E-mail de contato exibido na página de privacidade
const EMAIL_CONTATO = "santhi.oltramari@hotmail.com";
const ATUALIZADO_EM = "dezembro de 2026";

export const metadata = { title: "Termos e Privacidade — Tá Livre?" };

// MODELO de Termos de Uso e Política de Privacidade (LGPD).
// Revise com calma e, se possível, peça a um advogado para validar.
export default function Privacidade() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12 leading-relaxed">
      <Link href="/entrar" className="text-sm text-suave underline underline-offset-2">
        ← Voltar
      </Link>
      <h1 className="mt-6 text-3xl font-bold">Termos de Uso e Política de Privacidade</h1>
      <p className="mt-2 text-sm text-suave">Atualizado em {ATUALIZADO_EM}</p>

      <Secao titulo="1. O que é o Tá Livre?">
        Um app para músicos organizarem a própria agenda de shows e encontrarem outros músicos
        disponíveis na região. O uso é gratuito. Os acertos de cachê e contratação são feitos
        diretamente entre os músicos, fora do app; o Tá Livre? não participa nem se responsabiliza
        por eles.
      </Secao>

      <Secao titulo="2. Quais dados coletamos">
        <ul className="list-disc space-y-1 pl-5">
          <li>Da sua conta Google: nome, e-mail e foto.</li>
          <li>Informados por você: nome artístico, WhatsApp, Instagram (opcional), cidade, distância que topa ir,
            instrumentos, ano em que começou a tocar e links de vídeos (opcionais).</li>
          <li>Sua agenda: eventos (data, horário, local, cachê, observações) e períodos bloqueados.</li>
          <li>Uso do app: buscas feitas e cliques para chamar músicos, para melhorarmos o serviço.</li>
          <li>Avisos no celular (só se você ligar): um código do seu navegador que permite mandar os
            avisos. Desligue quando quiser em Perfil; ele é apagado na hora. Também registramos as
            chamadas urgentes que você faz (data, instrumento e cidade), para o limite diário.</li>
        </ul>
      </Secao>

      <Secao titulo="3. Quem vê o quê">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Outros músicos logados</strong> veem: nome, foto, cidade, instrumentos, WhatsApp, Instagram, tempo de experiência e vídeos
            (se você informar), quantos trabalhos você fechou pelo app e
            se cada dia está livre, ocupado em parte ou ocupado, com os horários ocupados (sem dizer o
            quê). Ao buscar por horário, eles podem ver se você está livre naquele horário.
          </li>
          <li>
            <strong>Ninguém além de você</strong> vê os detalhes dos seus eventos (nome, local,
            cachê, observações), o motivo dos seus bloqueios nem suas preferências (como o
            instrumento do som de show confirmado).
          </li>
          <li>
            <strong>Chamada urgente:</strong> quando alguém faz uma chamada e você está livre naquela
            data, você recebe um aviso com o primeiro nome da pessoa, o instrumento, a data e a cidade.
            Quem chamou não fica sabendo quem recebeu.
          </li>
          <li>
            <strong>Agenda:</strong> outros músicos veem, dia a dia, só os horários em que você está ocupado
            e os dias bloqueados — nunca o nome do show, o local, o motivo do bloqueio ou o cachê.
          </li>
          <li>
            <strong>Link da sua agenda:</strong> se você compartilhar o link, quem receber vê (sem precisar
            entrar no app) seu nome, foto, instrumentos, cidade, vídeos, Instagram e os horários ocupados, e
            pode te chamar no WhatsApp por um botão. O link não aparece no Google. Se você der um nome ao link
            (ex.: /m/seunome, para a bio do Instagram), qualquer pessoa que souber esse nome consegue abrir —
            dá para tirar o nome quando quiser.
          </li>
          <li>Visitantes sem login não veem nenhum dado, a não ser pelo link que você mesmo compartilhar.</li>
          <li>Não vendemos nem compartilhamos seus dados com anunciantes.</li>
        </ul>
      </Secao>

      <Secao titulo="4. Para que usamos e com qual base legal">
        Usamos seus dados para prestar o serviço que você pediu ao se cadastrar (execução de
        contrato, art. 7º, V da LGPD) e com o seu consentimento, registrado quando você aceita
        estes termos (art. 7º, I). Dados de uso servem para melhorar o app (legítimo interesse,
        art. 7º, IX).
      </Secao>

      <Secao titulo="5. Onde ficam os dados">
        Os dados ficam em servidores de nuvem dos nossos fornecedores de infraestrutura (Supabase
        e Vercel; os avisos no celular passam pelo serviço de avisos do seu navegador, como Google
        ou Apple, sempre criptografados), que podem estar fora do Brasil, com proteções de segurança como criptografia em
        trânsito e controle de acesso por usuário.
      </Secao>

      <Secao titulo="6. Seus direitos">
        Você pode, a qualquer momento: ver e corrigir seus dados (em Perfil › Editar perfil);
        excluir sua conta e todos os seus dados (em Perfil › Excluir minha conta); e pedir
        informações sobre o tratamento dos seus dados pelo e-mail{" "}
        <a href={`mailto:${EMAIL_CONTATO}`} className="underline underline-offset-2">
          {EMAIL_CONTATO}
        </a>
        .
      </Secao>

      <Secao titulo="7. Por quanto tempo guardamos">
        Enquanto sua conta existir. Ao excluir a conta, apagamos perfil, agenda e instrumentos na
        hora. Registros de uso ficam sem identificação pessoal.
      </Secao>

      <Secao titulo="8. Regras de uso">
        Não use o app para spam, para enganar outros músicos ou para fins que não sejam
        profissionais da música. Podemos suspender contas que descumprirem estas regras.
      </Secao>

      <Secao titulo="9. Mudanças">
        Se estes termos mudarem, avisaremos no app. Dúvidas:{" "}
        <a href={`mailto:${EMAIL_CONTATO}`} className="underline underline-offset-2">
          {EMAIL_CONTATO}
        </a>
        .
      </Secao>
    </main>
  );
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      <div className="mt-2 text-suave">{children}</div>
    </section>
  );
}
