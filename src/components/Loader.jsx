
const Loader = ({ message = "Loading..." }) => {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600"></div>

      <p className="mt-4 text-m text-gray-600">
        {message}
      </p>
    </div>
  );
};

export default Loader;
