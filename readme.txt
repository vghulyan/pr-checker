git clone <your-repo-url> pr
cd pr
npm link              # makes `pr` available globally
pr doctor             # confirm git + gh are set up
cd /path/to/some-project
pr init               # creates .prrc.json
# edit .prrc.json to match your project
# from a feature branch:
pr