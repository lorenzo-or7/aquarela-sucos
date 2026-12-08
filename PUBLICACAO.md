# Publicação — Aquarela Sucos

1. Crie `aquarela-sucos` no GitHub (público, sem README, licença ou .gitignore inicial).
2. Extraia o ZIP e abra PowerShell dentro de `aquarela-sucos`.
3. Execute:

```powershell
git init -b main
git add .
git commit -m "Publica protótipo Aquarela Sucos V2"
git remote add origin https://github.com/lorenzo-or7/aquarela-sucos.git
git push -u origin main
```

4. Abra Settings > Pages > Build and deployment > Source: GitHub Actions. Se necessário, execute novamente o workflow na aba Actions.
5. Após a execução bem-sucedida, acesse https://lorenzo-or7.github.io/aquarela-sucos/ .

O site é demonstrativo. Nenhum pagamento ou pedido real. O Kit Builder permanece desativado e noindex permanece ativo.

Para atualizações, use `git add .`, `git commit -m "Atualiza site"` e `git push`.
