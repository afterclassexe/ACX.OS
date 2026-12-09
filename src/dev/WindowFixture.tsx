import { useState } from "react";
export default function WindowFixture() {
  const [draft, setDraft] = useState("");
  return (
    <div className="p-6">
      <label>
        Development fixture draft
        <input
          className="block border p-2 w-full"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
      </label>
    </div>
  );
}
