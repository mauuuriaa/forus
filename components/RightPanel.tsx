import { LuFileText,  LuPlus, LuFileCode, LuVideo, LuFile } from "react-icons/lu";

const RightPanel = () => {
  const files = [
    { name: "Файл_1.pdf", icon: <LuFile className="text-red-500" /> },
    { name: "Файл_2.docx", icon: <LuFileText className="text-blue-500" /> },
    { name: "Файл_3.mov", icon: <LuVideo className="text-purple-500" /> },
    { name: "Файл_4.mp4", icon: <LuVideo className="text-purple-500" /> },
  ];

  return (
    <aside className="w-80 p-6 flex flex-col gap-6 hidden xl:flex">
      {/* Action Buttons */}
      <div className="space-y-3">
        <button className="w-full bg-[#005CB9] text-white p-4 rounded-xl flex items-center gap-3 hover:bg-[#004a96] transition-shadow shadow-md">
          <LuFileText size={20} />
          <span className="font-medium text-sm">Проект протокола</span>
        </button>
        <button className="w-full bg-[#164E85] text-white p-4 rounded-xl flex items-center gap-3 hover:bg-[#0d3b66] transition-shadow shadow-md">
          
          <span className="font-medium text-sm">Аналитическая записка</span>
        </button>
      </div>

      {/* File Management */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 flex-1">
        <button className="flex items-center gap-2 w-full py-2 px-4 border border-slate-300 rounded-lg text-sm mb-6 hover:bg-slate-50">
          <LuPlus size={16} />
          Добавить файл
        </button>

        <ul className="space-y-4">
          {files.map((file, idx) => (
            <li key={idx} className="flex items-center gap-3 text-sm text-slate-600 hover:text-black cursor-pointer">
              {file.icon}
              {file.name}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
};

export default RightPanel;