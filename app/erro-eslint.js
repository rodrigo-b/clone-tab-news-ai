// Erro proposital: falta a prop "key" nos itens (react/jsx-key).
export default function ErroEslint({ nomes }) {
  return (
    <ul>
      {nomes.map((nome) => (
        <li>{nome}</li>
      ))}
    </ul>
  );
}
