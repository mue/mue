type Connection = { saveData?: boolean };

export const savesData = () => {
  return (navigator as { connection?: Connection }).connection?.saveData === true;
};
