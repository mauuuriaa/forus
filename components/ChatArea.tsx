import { FiSend } from "react-icons/fi";

const ChatArea = () => {
  return (
    <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full p-6 overflow-y-auto custom-scrollbar">
      {/* User Query Bubble */}
      <div className="self-end max-w-[80%] bg-[#E9ECEF] p-5 rounded-2xl rounded-tr-none mb-6 text-sm leading-relaxed">
        Помоги подготовить протокол встречи. Мне нужно: <br />
        Список всех присутствующих. <br />
        Краткое резюме обсуждения...
      </div>

      {/* AI Response Bubble */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-20">
        <div className="text-sm space-y-4">
          <p className="flex items-center gap-2">📝 <strong>Протокол встречи: Модуль «Логистика 2.0»</strong></p>
          <p>Дата: 3 февраля 2026 г.</p>
          <p>Участники: Алексей (СА), Марина (Product Owner), Иван (Техлид логистики).</p>
          
          <div className="mt-4">
            <h4 className="font-bold mb-2">Функциональные требования:</h4>
            <ul className="list-none space-y-3">
              <li>FR-1: Система должна передавать координаты курьера каждые 30 секунд.</li>
              <li>FR-2: При потере связи данные должны кешироваться на устройстве...</li>
            </ul>
          </div>

          <div className="mt-4">
            <h4 className="font-bold mb-2">Action Items:</h4>
            <p>Алексей: Описать формат JSON-пакета (до 06.02).</p>
          </div>
        </div>
      </div>

      {/* Sticky Input Field */}
      <div className="mt-auto pb-6">
        <div className="relative flex items-center">
          <input 
            type="text" 
            placeholder="Задайте ваш вопрос..." 
            className="w-full py-4 px-6 pr-14 rounded-full border border-slate-300 focus:outline-none focus:border-[#005CB9] shadow-sm"
          />
          <button className="absolute right-3 p-2 bg-[#005CB9] text-white rounded-full hover:bg-[#004a96] transition-colors">
            <FiSend size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatArea;