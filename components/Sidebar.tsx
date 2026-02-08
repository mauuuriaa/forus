import { LuPlus, LuMessageSquare } from "react-icons/lu";

const Sidebar = () => {
  const history = ["Чат №1", "Чат №2", "Чат №3"];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col p-6 hidden lg:flex">
      {/* Logo */}
      <div className="flex items-center gap-3 mb-10">
        <div className="w-10 h-10 bg-[#005CB9] rounded-full flex items-center justify-center text-white">
          <LuMessageSquare size={20} />
        </div>
        <h1 className="text-xl font-semibold tracking-tight">AI - ассистент</h1>
      </div>

      {/* New Chat Button */}
      <button className="flex items-center justify-center gap-2 w-full py-2.5 border border-slate-300 rounded-full hover:bg-slate-50 transition-colors mb-8 text-sm font-medium">
        <LuPlus size={18} />
        Новый чат
      </button>

      {/* History */}
      <nav>
        <h3 className="text-sm font-semibold text-slate-500 mb-4">История чатов</h3>
        <ul className="space-y-2">
          {history.map((item, idx) => (
            <li key={idx} className="text-sm py-2 px-1 hover:text-[#005CB9] cursor-pointer transition-colors">
              {item}
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
};

export default Sidebar;